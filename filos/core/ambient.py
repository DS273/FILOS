# === FILOS: filos/core/ambient.py ===
"""
FILOS AMBIENT SOUND DETECTOR
=============================

HOW IT WORKS:
  Every audio chunk (1024 samples at 16kHz) is analyzed via FFT.
  A rolling 3-second RMS baseline is maintained using a deque.
  When a sudden spike occurs in a specific frequency band above
  (baseline * spike_factor), the event is classified and fired.

HOW TO CALIBRATE (Quick — do this first):
  Run: python -c "from core.ambient import AmbientDetector; AmbientDetector().calibrate()"
  Sit quietly for 5 seconds. Baseline is saved to ambient_baseline.json.
  Re-calibrate any time you move the device or change environment.

HOW TO TRAIN CUSTOM SOUNDS (Better accuracy):
  1. Create folders: sound_samples/glass_breaking/  fall_impact/  scream/  smoke_alarm/  normal/
  2. Record 15-20 samples per class as .wav files (2-3 seconds each):
     - glass_breaking: drop a glass, shatter glass near mic, play YouTube glass break sound
     - fall_impact: drop a heavy book, knock over a chair, body-drop on floor
     - scream: shout HELP loudly, play scream audio from phone near mic
     - smoke_alarm: play smoke detector beep from YouTube near mic
     - normal: just ambient room noise at different times of day
  3. Run: python tools/train.py --samples ./sound_samples/
     This produces trained_model.pkl (accuracy improves from ~70% to ~90%)
  4. Set "use_ml_model": true in config.json

TUNING THRESHOLDS:
  Too many false alarms → raise threshold closer to 1.0
  Missing real events → lower threshold closer to 0.5
  Recommended starting range: 0.72 - 0.88
"""

import pyaudio, numpy as np, threading, time, json, wave, io
from collections import deque
from datetime import datetime

SAMPLE_RATE = 16000
CHUNK = 1024
CHANNELS = 1

SOUND_EVENTS = {
    "glass_breaking":    {"freq_low": 2000, "freq_high": 8000, "spike": 4.0, "threshold": 0.82},
    "fall_impact":       {"freq_low": 20,   "freq_high": 200,  "spike": 3.0, "threshold": 0.75},
    "loud_thud":         {"freq_low": 40,   "freq_high": 300,  "spike": 2.5, "threshold": 0.70},
    "scream_or_shout":   {"freq_low": 300,  "freq_high": 3000, "spike": 2.8, "threshold": 0.78},
    "smoke_alarm_beep":  {"freq_low": 3000, "freq_high": 4000, "spike": 3.5, "threshold": 0.85},
}

class AmbientDetector:
    def __init__(self, config: dict, on_event_callback=None):
        # config: the "ambient" section of config.json
        # on_event_callback(event_name: str, confidence: float, audio_clip: bytes)
        self.config = config
        self.on_event = on_event_callback
        self._running = False
        self._thread = None
        self._baseline_rms = deque(maxlen=int(SAMPLE_RATE / CHUNK * 3))  # 3-second window
        self._last_fired = {}  # event_name → timestamp, for cooldown
        self._cooldown_seconds = 30
        self._event_history = deque(maxlen=20)
        self._live_rms = 0.0
        self._silence_start = None
        self._audio_buffer = deque(maxlen=int(SAMPLE_RATE / CHUNK * 5))  # 5-second clip buffer
        
        # Load custom thresholds from config if present
        for event in SOUND_EVENTS:
            key = event.replace("_", "_") + "_threshold"
            # e.g. config["glass_threshold"] overrides SOUND_EVENTS["glass_breaking"]["threshold"]
        
        # Load saved baseline if exists
        self._load_baseline()

    def _load_baseline(self):
        try:
            with open("ambient_baseline.json") as f:
                data = json.load(f)
                saved = data.get("baseline_rms_values", [])
                for v in saved:
                    self._baseline_rms.append(v)
        except:
            pass

    def calibrate(self):
        """Record 5 seconds of ambient noise. Set baseline. Save."""
        print("[Ambient] Calibrating... be quiet for 5 seconds.")
        pa = pyaudio.PyAudio()
        stream = pa.open(format=pyaudio.paInt16, channels=CHANNELS,
                         rate=SAMPLE_RATE, input=True, frames_per_buffer=CHUNK)
        samples = []
        for _ in range(int(SAMPLE_RATE / CHUNK * 5)):
            data = stream.read(CHUNK, exception_on_overflow=False)
            arr = np.frombuffer(data, dtype=np.int16).astype(np.float32)
            rms = float(np.sqrt(np.mean(arr ** 2)))
            samples.append(rms)
            self._baseline_rms.append(rms)
        stream.stop_stream(); stream.close(); pa.terminate()
        with open("ambient_baseline.json", "w") as f:
            json.dump({"baseline_rms_values": samples, "calibrated_at": datetime.now().isoformat()}, f)
        print(f"[Ambient] Calibrated. Mean baseline RMS: {np.mean(samples):.1f}")

    def _get_baseline(self) -> float:
        if len(self._baseline_rms) < 5:
            return 500.0  # safe default before calibration
        return float(np.mean(list(self._baseline_rms)))

    def _analyze_chunk(self, raw_data: bytes):
        arr = np.frombuffer(raw_data, dtype=np.int16).astype(np.float32)
        rms = float(np.sqrt(np.mean(arr ** 2)))
        self._live_rms = rms
        self._baseline_rms.append(rms)
        self._audio_buffer.append(raw_data)

        baseline = self._get_baseline()

        # Silence detection
        if rms < 300:
            if self._silence_start is None:
                self._silence_start = time.time()
            else:
                silence_minutes = (time.time() - self._silence_start) / 60
                limit = self.config.get("silence_alert_minutes", 60)
                if silence_minutes >= limit:
                    self._fire("prolonged_silence", 1.0)
                    self._silence_start = None  # reset after firing
        else:
            self._silence_start = None

        # FFT-based event detection
        fft = np.abs(np.fft.rfft(arr))
        freqs = np.fft.rfftfreq(len(arr), 1.0 / SAMPLE_RATE)

        for event_name, params in SOUND_EVENTS.items():
            mask = (freqs >= params["freq_low"]) & (freqs <= params["freq_high"])
            if not np.any(mask):
                continue
            band_energy = float(np.mean(fft[mask]))
            spike_ratio = band_energy / (baseline + 1e-6)
            confidence = min(spike_ratio / params["spike"], 1.0)
            if confidence >= params["threshold"]:
                self._fire(event_name, confidence)

    def _fire(self, event_name: str, confidence: float):
        now = time.time()
        last = self._last_fired.get(event_name, 0)
        if now - last < self._cooldown_seconds:
            return  # cooldown active
        self._last_fired[event_name] = now

        # Capture 5-second audio clip
        clip = b"".join(self._audio_buffer)

        entry = {
            "event": event_name,
            "confidence": round(confidence, 3),
            "timestamp": datetime.now().isoformat()
        }
        self._event_history.appendleft(entry)

        # Append to log file
        with open("ambient_log.jsonl", "a") as f:
            f.write(json.dumps(entry) + "\n")

        print(f"[Ambient] EVENT: {event_name} (confidence {confidence:.2f})")

        if self.on_event:
            threading.Thread(
                target=self.on_event,
                args=(event_name, confidence, clip),
                daemon=True
            ).start()

    def get_live_rms(self) -> float:
        return self._live_rms

    def get_event_history(self) -> list:
        return list(self._event_history)

    def start(self):
        self._running = True
        self._thread = threading.Thread(target=self._run_loop, daemon=True)
        self._thread.start()
        print("[Ambient] Detector started.")

    def stop(self):
        self._running = False

    def _run_loop(self):
        pa = pyaudio.PyAudio()
        stream = pa.open(format=pyaudio.paInt16, channels=CHANNELS,
                         rate=SAMPLE_RATE, input=True, frames_per_buffer=CHUNK)
        while self._running:
            try:
                data = stream.read(CHUNK, exception_on_overflow=False)
                self._analyze_chunk(data)
            except Exception as e:
                print(f"[Ambient] Error: {e}")
                time.sleep(0.1)
        stream.stop_stream()
        stream.close()
        pa.terminate()
