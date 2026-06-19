# === FILOS: filos/core/tts.py ===
"""Offline text-to-speech using pyttsx3."""
import pyttsx3, threading, json, os, time

class TTS:
    def __init__(self, config: dict):
        self._engine = None
        self._speaking = False
        self._lock = threading.Lock()
        self._speed = config.get("voice_speed", 155)
        self._voice_id = config.get("voice_id", "")
        self._silent = config.get("silent_mode", False)
        self._init()

    def _init(self):
        try:
            self._engine = pyttsx3.init()
            self._engine.setProperty("rate", self._speed)
            if self._voice_id:
                self._engine.setProperty("voice", self._voice_id)
        except Exception as e:
            print(f"[TTS] Init failed: {e}")

    def speak(self, text: str):
        if self._silent:
            print(f"[TTS-silent] {text}")
            return
        if not self._engine:
            print(f"[TTS-fallback] {text}")
            return
        with self._lock:
            self._speaking = True
            try:
                self._engine.say(text)
                self._engine.runAndWait()
            except Exception as e:
                print(f"[TTS] Error: {e}")
            finally:
                self._speaking = False

    def speak_async(self, text: str):
        threading.Thread(target=self.speak, args=(text,), daemon=True).start()

    def is_speaking(self) -> bool:
        return self._speaking

    def get_voices(self) -> list:
        if not self._engine:
            return []
        return [{"id": v.id, "name": v.name} for v in self._engine.getProperty("voices")]
