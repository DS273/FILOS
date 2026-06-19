# === FILOS: filos/core/wake_word.py ===
"""
Wake word detector for "FILOS".
Primary: Vosk offline STT — listens in short 2-second bursts, checks phonetic variants.
Fallback: faster-whisper burst detection if Vosk model not found.

Accepted pronunciations:
  filos, feelosh, feelos, feelose, felos, phylos, fillos,
  feel us, fee loss, philos, fuelos, files, phelos, feelows
"""

import os, json, threading, time, pyaudio, queue
import numpy as np

SAMPLE_RATE = 16000
CHUNK = 4000  # 0.25 second chunks
CHANNELS = 1

class WakeWordDetector:
    def __init__(self, config: dict, on_detected_callback):
        self.variants = config.get("wake_word_variants", ["filos", "feelos"])
        self.vosk_path = config.get("vosk_model_path", "vosk-model-small-en-us")
        self.callback = on_detected_callback
        self._running = False
        self._thread = None
        self._use_vosk = os.path.exists(self.vosk_path)
        if not self._use_vosk:
            print(f"[WakeWord] Vosk model not found at '{self.vosk_path}'. Using Whisper burst mode.")

    def _text_matches(self, text: str) -> bool:
        text = text.lower().strip()
        return any(v in text for v in self.variants)

    def start(self):
        self._running = True
        self._thread = threading.Thread(
            target=self._vosk_loop if self._use_vosk else self._whisper_burst_loop,
            daemon=True
        )
        self._thread.start()
        print(f"[WakeWord] Listening for FILOS... ({'Vosk' if self._use_vosk else 'Whisper burst'})")

    def stop(self):
        self._running = False

    def _vosk_loop(self):
        from vosk import Model, KaldiRecognizer
        model = Model(self.vosk_path)
        rec = KaldiRecognizer(model, SAMPLE_RATE)
        pa = pyaudio.PyAudio()
        stream = pa.open(format=pyaudio.paInt16, channels=CHANNELS,
                         rate=SAMPLE_RATE, input=True, frames_per_buffer=CHUNK)
        while self._running:
            data = stream.read(CHUNK, exception_on_overflow=False)
            if rec.AcceptWaveform(data):
                result = json.loads(rec.Result())
                text = result.get("text", "")
                if text and self._text_matches(text):
                    print(f"[WakeWord] Triggered by Vosk: '{text}'")
                    self.callback()
            else:
                partial = json.loads(rec.PartialResult()).get("partial", "")
                if partial and self._text_matches(partial):
                    print(f"[WakeWord] Triggered by partial: '{partial}'")
                    rec.Reset()
                    self.callback()
        stream.stop_stream(); stream.close(); pa.terminate()

    def _whisper_burst_loop(self):
        """Record 2-second bursts every 2.5 seconds and check for wake word."""
        from faster_whisper import WhisperModel
        import wave, io, tempfile
        model = WhisperModel("tiny", device="cpu", compute_type="int8")
        pa = pyaudio.PyAudio()
        while self._running:
            stream = pa.open(format=pyaudio.paInt16, channels=CHANNELS,
                             rate=SAMPLE_RATE, input=True, frames_per_buffer=CHUNK)
            frames = []
            for _ in range(int(SAMPLE_RATE / CHUNK * 2)):  # 2 seconds
                frames.append(stream.read(CHUNK, exception_on_overflow=False))
            stream.stop_stream(); stream.close()

            buf = io.BytesIO()
            with wave.open(buf, "wb") as wf:
                wf.setnchannels(CHANNELS)
                wf.setsampwidth(2)
                wf.setframerate(SAMPLE_RATE)
                wf.writeframes(b"".join(frames))

            with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
                f.write(buf.getvalue())
                tmp = f.name

            try:
                segs, _ = model.transcribe(tmp, language="en", beam_size=1)
                text = " ".join(s.text for s in segs).strip()
                if text and self._text_matches(text):
                    print(f"[WakeWord] Triggered by Whisper: '{text}'")
                    self.callback()
            except:
                pass
            finally:
                os.unlink(tmp)

            time.sleep(0.3)
        pa.terminate()
