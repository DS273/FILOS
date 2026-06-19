# === FILOS: filos/core/stt.py ===
"""Speech-to-text using faster-whisper. Records until 2 seconds of silence."""

import io, wave, time, struct, pyaudio, tempfile, os
from faster_whisper import WhisperModel

SAMPLE_RATE = 16000
CHUNK = 1024
CHANNELS = 1
SILENCE_THRESH = 500
SILENCE_LIMIT = 2.0
MAX_SECS = 12

_model = None

def get_model():
    global _model
    if _model is None:
        print("[STT] Loading Whisper tiny model...")
        _model = WhisperModel("tiny", device="cpu", compute_type="int8")
        print("[STT] Whisper ready.")
    return _model

def record_until_silence(is_tts_speaking=None) -> bytes:
    if is_tts_speaking:
        while is_tts_speaking():
            time.sleep(0.05)
        time.sleep(0.3)

    pa = pyaudio.PyAudio()
    stream = pa.open(format=pyaudio.paInt16, channels=CHANNELS,
                     rate=SAMPLE_RATE, input=True, frames_per_buffer=CHUNK)
    frames = []
    silence_start = None
    start = time.time()
    print("[STT] Recording...")

    while True:
        data = stream.read(CHUNK, exception_on_overflow=False)
        frames.append(data)
        shorts = struct.unpack(f"{len(data)//2}h", data)
        amp = max(abs(s) for s in shorts) if shorts else 0
        if amp < SILENCE_THRESH:
            if silence_start is None:
                silence_start = time.time()
            elif time.time() - silence_start > SILENCE_LIMIT:
                break
        else:
            silence_start = None
        if time.time() - start > MAX_SECS:
            break

    stream.stop_stream(); stream.close(); pa.terminate()

    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(CHANNELS)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(b"".join(frames))
    return buf.getvalue()

def transcribe(audio_bytes: bytes) -> str:
    model = get_model()
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        f.write(audio_bytes)
        tmp = f.name
    try:
        segs, _ = model.transcribe(tmp, language="en", beam_size=1,
                                   vad_filter=True,
                                   vad_parameters={"min_silence_duration_ms": 500})
        text = " ".join(s.text for s in segs).strip()
        print(f"[STT] Heard: '{text}'")
        return text
    except Exception as e:
        print(f"[STT] Error: {e}")
        return ""
    finally:
        os.unlink(tmp)

def listen_and_transcribe(is_tts_speaking=None) -> str:
    audio = record_until_silence(is_tts_speaking)
    return transcribe(audio)
