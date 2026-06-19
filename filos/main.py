# === FILOS: filos/main.py ===
import os, sys, json, threading, tkinter as tk
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from core.brain import Brain
from core.stt import listen_and_transcribe, get_model as preload_stt
from core.tts import TTS
from core.wake_word import WakeWordDetector
from core.ambient import AmbientDetector
from agents.alerts import AlertAgent
from agents.medications import MedicationAgent
from agents.wellness import WellnessAgent
from agents.health_sync import HealthSyncAgent
from gui.app import FilosApp, FilosState

def load_config() -> dict:
    path = os.path.join(os.path.dirname(__file__), "config.json")
    if not os.path.exists(path):
        print("[!] config.json not found. Copy config.json.template to config.json and fill in your details.")
        sys.exit(1)
    with open(path) as f:
        return json.load(f)

def main():
    config = load_config()

    print("[FILOS] Initializing components...")

    # Core
    brain = Brain(config)
    tts = TTS(config)
    
    # Preload STT model in background
    threading.Thread(target=preload_stt, daemon=True).start()

    # Agents
    alert_agent = AlertAgent(config)
    med_agent = MedicationAgent(config)
    wellness_agent = WellnessAgent()
    health_agent = HealthSyncAgent(config)

    # Shared state
    state = FilosState(
        senior_name=config.get("senior_name", "Aunty"),
        family_contacts=config.get("family_contacts", []),
        medications=med_agent.get_schedule()
    )

    # Build GUI first (Tkinter must run on main thread)
    root = tk.Tk()
    
    # STT wrapper using module-level function
    class STTWrapper:
        def listen_and_transcribe(self, is_tts_speaking=None):
            from core.stt import listen_and_transcribe as _lts
            return _lts(is_tts_speaking)
    stt = STTWrapper()

    app = FilosApp(
        root=root,
        state=state,
        agents={"alerts": alert_agent, "medications": med_agent,
                "wellness": wellness_agent, "health_sync": health_agent},
        core={"brain": brain, "tts": tts, "stt": stt, "ambient": None, "wake_word": None}
    )

    # Ambient detector — fires into app
    def on_ambient_event(event_name: str, confidence: float, audio_clip: bytes):
        print(f"[Main] Ambient event: {event_name} ({confidence:.2f})")
        # Always log alert
        alert_agent.send_ambient_alert(event_name, confidence)
        # Critical events trigger SOS countdown in UI
        critical = ["fall_impact", "scream_or_shout", "smoke_alarm_beep", "glass_breaking"]
        if event_name in critical and confidence > 0.72:
            root.after(0, lambda: app.on_ambient_emergency(event_name, confidence))

    ambient = AmbientDetector(config.get("ambient", {}), on_event_callback=on_ambient_event)
    app.core["ambient"] = ambient
    ambient.start()

    # Wake word detector
    def on_wake_word():
        root.after(0, app.on_wake_word)

    wake = WakeWordDetector(config, on_detected_callback=on_wake_word)
    app.core["wake_word"] = wake
    wake.start()

    print("[FILOS] All systems online. Say 'FILOS' to begin.")

    def on_close():
        print("[FILOS] Shutting down...")
        ambient.stop()
        wake.stop()
        root.destroy()
        sys.exit(0)

    root.protocol("WM_DELETE_WINDOW", on_close)
    root.mainloop()

if __name__ == "__main__":
    main()
