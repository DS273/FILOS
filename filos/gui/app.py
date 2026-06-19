# === FILOS: filos/gui/app.py ===
"""
Main FILOS app window. Two tabs: Elder View + Family View.
Holds shared FilosState passed to both tabs.
1-second poll loop drives all live updates.
"""
import tkinter as tk
from tkinter import ttk
from dataclasses import dataclass, field
from typing import List
import threading

from gui.elder_tab import ElderTab
from gui.family_tab import FamilyTab

@dataclass
class FilosState:
    senior_name: str = "Aunty"
    app_state: str = "STANDBY"      # STANDBY | LISTENING | THINKING | SPEAKING
    last_response: str = ""
    last_heard: str = ""             # what the senior last said
    seconds_since_heard: int = 0
    current_mood: str = "unknown"
    current_mood_emoji: str = "❓"
    medications: list = field(default_factory=list)
    alert_history: list = field(default_factory=list)
    ambient_events: list = field(default_factory=list)
    is_sos_active: bool = False
    sos_trigger: str = ""
    family_contacts: list = field(default_factory=list)
    vitals: dict = field(default_factory=dict)
    live_rms: float = 0.0

class FilosApp:
    def __init__(self, root: tk.Tk, state: FilosState, agents: dict, core: dict):
        self.root = root
        self.state = state
        self.agents = agents    # {"alerts", "medications", "wellness", "health_sync"}
        self.core = core        # {"brain", "tts", "stt", "wake_word", "ambient"}

        self.root.title("FILOS — Senior Companion")
        self.root.geometry("1100x750")
        self.root.minsize(900, 600)
        self.root.configure(bg="#0f0f0f")

        self._setup_tabs()
        self._bind_keys()
        self._start_poll()

    def _setup_tabs(self):
        style = ttk.Style()
        style.theme_use("clam")
        style.configure("TNotebook", background="#0f0f0f", borderwidth=0)
        style.configure("TNotebook.Tab", background="#1a1a1a", foreground="#888888",
                        font=("Helvetica", 13, "bold"), padding=(20, 10))
        style.map("TNotebook.Tab",
                  background=[("selected", "#FF6B47")],
                  foreground=[("selected", "#ffffff")])

        self.notebook = ttk.Notebook(self.root)
        self.notebook.pack(fill="both", expand=True)

        self.elder_frame = tk.Frame(self.notebook, bg="#FFF8F0")
        self.family_frame = tk.Frame(self.notebook, bg="#0f0f0f")

        self.notebook.add(self.elder_frame, text="👴  ELDER VIEW")
        self.notebook.add(self.family_frame, text="👨‍👩‍👧  FAMILY VIEW")

        self.elder_tab = ElderTab(self.elder_frame, self.state, self.agents, self.core)
        self.family_tab = FamilyTab(self.family_frame, self.state, self.agents, self.core)

    def _bind_keys(self):
        self.root.bind("<F1>", lambda e: self.notebook.select(0))
        self.root.bind("<F2>", lambda e: self.notebook.select(1))

    def _start_poll(self):
        self._poll()

    def _poll(self):
        try:
            # Update medications status
            self.state.medications = self.agents["medications"].get_schedule()

            # Check for overdue meds
            due = self.agents["medications"].check_due()
            if due and not self.state.is_sos_active:
                self.elder_tab.show_medication_reminder(due)

            # Update alert history from ambient
            ambient_events = self.core["ambient"].get_event_history() if self.core["ambient"] else []
            if ambient_events != self.state.ambient_events:
                self.state.ambient_events = ambient_events
                # Merge into alert_history
                for ev in ambient_events[:3]:
                    alert = {"type": "ambient", "event": ev["event"],
                             "confidence": ev.get("confidence", 0),
                             "timestamp": ev["timestamp"]}
                    if alert not in self.state.alert_history:
                        self.state.alert_history.insert(0, alert)

            # Update live RMS for waveform
            self.state.live_rms = self.core["ambient"].get_live_rms() if self.core["ambient"] else 0.0

            # Mood from wellness
            latest_mood = self.agents["wellness"].get_latest_mood()
            self.state.current_mood = latest_mood.get("mood", "unknown")
            self.state.current_mood_emoji = latest_mood.get("emoji", "❓")

            # Vitals from health_sync
            self.state.vitals = self.agents["health_sync"].get_latest_vitals()

            # SOS auto-trigger on emergency ambient events
            if not self.state.is_sos_active:
                critical = ["fall_impact", "scream_or_shout", "smoke_alarm_beep"]
                for ev in ambient_events[:1]:
                    if ev["event"] in critical and ev.get("confidence", 0) > 0.75:
                        self.on_ambient_emergency(ev["event"], ev["confidence"])
                        break

            # Refresh both tabs
            self.elder_tab.refresh()
            self.family_tab.refresh()

        except Exception as e:
            print(f"[Poll] Error: {e}")

        self.root.after(1000, self._poll)

    def on_wake_word(self):
        """Called from WakeWordDetector thread."""
        self.root.after(0, self._handle_wake_word)

    def _handle_wake_word(self):
        self.state.app_state = "LISTENING"
        self.elder_tab.refresh()
        self.core["tts"].speak_async("Yes?")

        def listen_and_respond():
            text = self.core["stt"].listen_and_transcribe(
                is_tts_speaking=self.core["tts"].is_speaking
            )
            if not text:
                self.root.after(0, lambda: self._set_standby())
                return
            self.root.after(0, lambda: self._set_state("THINKING", f'You said: "{text}"'))
            self.state.last_heard = text

            result = self.core["brain"].respond(text)
            response_text = result.get("response", "")
            intent = result.get("intent", "general")
            urgency = result.get("urgency", "low")

            # Log mood if wellness intent
            if intent == "wellness":
                words = text.lower().split()
                mood_words = ["happy","good","great","tired","sad","lonely","pain","sick","fine","okay"]
                for w in mood_words:
                    if w in words:
                        self.agents["wellness"].log_mood(w, text)
                        break

            # Mark medication taken
            if intent == "medication" and any(w in text.lower() for w in ["took", "taken", "had", "done"]):
                self.agents["medications"].mark_taken(text)

            # Handle emergency
            if urgency == "emergency" or intent == "emergency":
                self.root.after(0, lambda: self.on_ambient_emergency("voice_emergency", 1.0))

            self.root.after(0, lambda: self._deliver_response(response_text))

        threading.Thread(target=listen_and_respond, daemon=True).start()

    def _deliver_response(self, text: str):
        self.state.last_response = text
        self.state.app_state = "SPEAKING"
        self.elder_tab.refresh()
        self.core["tts"].speak_async(text)
        self.root.after(len(text) * 60 + 1500, self._set_standby)

    def _set_state(self, state: str, response: str = ""):
        self.state.app_state = state
        if response:
            self.state.last_response = response
        self.elder_tab.refresh()

    def _set_standby(self):
        self.state.app_state = "STANDBY"
        self.state.last_response = ""
        self.elder_tab.refresh()

    def on_ambient_emergency(self, event: str, confidence: float):
        """Called when ambient detector fires a critical event."""
        if self.state.is_sos_active:
            return
        self.state.is_sos_active = True
        self.state.sos_trigger = event
        self.root.after(0, lambda: self.elder_tab.show_sos_overlay(event, confidence))

    def on_sos_confirmed(self, trigger: str):
        self.agents["alerts"].send_sos(trigger)
        entry = {"type": "SOS", "event": "SOS_SENT", "trigger": trigger,
                 "timestamp": __import__("datetime").datetime.now().isoformat()}
        self.state.alert_history.insert(0, entry)
        self.state.is_sos_active = False

    def on_sos_cancelled(self):
        self.state.is_sos_active = False
        entry = {"type": "SOS", "event": "SOS_CANCELLED",
                 "timestamp": __import__("datetime").datetime.now().isoformat()}
        self.state.alert_history.insert(0, entry)
