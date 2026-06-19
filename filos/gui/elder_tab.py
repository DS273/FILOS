# === FILOS: filos/gui/elder_tab.py ===
import tkinter as tk
from tkinter import messagebox
import threading
import time
import math
import random

class ElderTab:
    def __init__(self, parent: tk.Frame, state, agents: dict, core: dict):
        self.parent = parent
        self.state = state
        self.agents = agents
        self.core = core

        self.parent.configure(bg="#FFF8F0")  # Warm white

        # Main Layout container
        self.main_container = tk.Frame(self.parent, bg="#FFF8F0", padx=40, pady=30)
        self.main_container.pack(fill="both", expand=True)

        # Header Section
        self.header_frame = tk.Frame(self.main_container, bg="#FFF8F0")
        self.header_frame.pack(fill="x", pady=(0, 20))

        self.title_label = tk.Label(
            self.header_frame,
            text="● FILOS COMPANION",
            font=("Helvetica", 32, "bold"),
            fg="#FF6B47",  # Soft coral
            bg="#FFF8F0"
        )
        self.title_label.pack(side="left")

        self.status_pill = tk.Label(
            self.header_frame,
            text="🟢 ACTIVE",
            font=("Helvetica", 18, "bold"),
            fg="#2ECC71",
            bg="#FFF8F0",
            padx=10,
            pady=5
        )
        self.status_pill.pack(side="right")

        self.user_label = tk.Label(
            self.main_container,
            text=f"Hello, {self.state.senior_name} lah!",
            font=("Helvetica", 24, "medium" if "medium" in tk.font.families() else "bold"),
            fg="#2C3E50",
            bg="#FFF8F0"
        )
        self.user_label.pack(anchor="w", pady=(0, 20))

        # Central Instruction Area
        self.speech_card = tk.Frame(
            self.main_container,
            bg="#FFFFFF",
            bd=0,
            highlightbackground="#E2D4C9",
            highlightthickness=1,
            padx=30,
            pady=40
        )
        self.speech_card.pack(fill="x", pady=20)

        self.speech_prompt = tk.Label(
            self.speech_card,
            text="SAY \"FILOS\" TO TALK",
            font=("Helvetica", 36, "bold"),
            fg="#FF6B47",
            bg="#FFFFFF",
            justify="center"
        )
        self.speech_prompt.pack(pady=(0, 15))

        self.speech_subtext = tk.Label(
            self.speech_card,
            text="(FILOS is listening for your voice 24/7)",
            font=("Helvetica", 20),
            fg="#7F8C8D",
            bg="#FFFFFF"
        )
        self.speech_subtext.pack()

        # Waveform Canvas
        self.wave_container = tk.Frame(self.main_container, bg="#FFF8F0")
        self.wave_container.pack(fill="x", pady=20)

        self.wave_label = tk.Label(
            self.wave_container,
            text="● AMBIENT MONITOR",
            font=("Helvetica", 16, "bold"),
            fg="#7F8C8D",
            bg="#FFF8F0"
        )
        self.wave_label.pack(anchor="w", pady=(0, 5))

        self.wave_canvas = tk.Canvas(
            self.wave_container,
            height=80,
            bg="#FFFFFF",
            highlightthickness=1,
            highlightbackground="#E2D4C9"
        )
        self.wave_canvas.pack(fill="x")
        self.bar_ids = []
        self._setup_waveform()

        # Tactile Action Grid
        self.grid_frame = tk.Frame(self.main_container, bg="#FFF8F0")
        self.grid_frame.pack(fill="both", expand=True, pady=10)

        # 4 tactile buttons
        self.btn_meds = tk.Button(
            self.grid_frame,
            text="💊   MEDICINES",
            font=("Helvetica", 22, "bold"),
            bg="#3498DB",
            fg="#FFFFFF",
            activebackground="#2980B9",
            activeforeground="#FFFFFF",
            relief="flat",
            bd=0,
            cursor="hand2",
            command=self.on_meds_click
        )
        self.btn_meds.grid(row=0, column=0, sticky="nsew", padx=10, pady=10)

        self.btn_family = tk.Button(
            self.grid_frame,
            text="📞   CALL FAMILY",
            font=("Helvetica", 22, "bold"),
            bg="#2ECC71",
            fg="#FFFFFF",
            activebackground="#27AE60",
            activeforeground="#FFFFFF",
            relief="flat",
            bd=0,
            cursor="hand2",
            command=self.on_family_click
        )
        self.btn_family.grid(row=0, column=1, sticky="nsew", padx=10, pady=10)

        self.btn_sos = tk.Button(
            self.grid_frame,
            text="🆘   SOS NOW",
            font=("Helvetica", 22, "bold"),
            bg="#E74C3C",
            fg="#FFFFFF",
            activebackground="#C0392B",
            activeforeground="#FFFFFF",
            relief="flat",
            bd=0,
            cursor="hand2",
            command=self.on_sos_click
        )
        self.btn_sos.grid(row=1, column=0, sticky="nsew", padx=10, pady=10)

        self.btn_music = tk.Button(
            self.grid_frame,
            text="🎵   PLAY MUSIC",
            font=("Helvetica", 22, "bold"),
            bg="#F1C40F",
            fg="#FFFFFF",
            activebackground="#F39C12",
            activeforeground="#FFFFFF",
            relief="flat",
            bd=0,
            cursor="hand2",
            command=self.on_music_click
        )
        self.btn_music.grid(row=1, column=1, sticky="nsew", padx=10, pady=10)

        self.grid_frame.rowconfigure(0, weight=1)
        self.grid_frame.rowconfigure(1, weight=1)
        self.grid_frame.columnconfigure(0, weight=1)
        self.grid_frame.columnconfigure(1, weight=1)

        # Start animation
        self._animate_waveform()

    def _setup_waveform(self):
        self.wave_canvas.update()
        width = self.wave_canvas.winfo_width()
        if width < 100:
            width = 800  # Default initial estimation before window renders fully
        num_bars = 40
        self.bar_width = width / num_bars
        self.heights = [10] * num_bars
        for i in range(num_bars):
            x0 = i * self.bar_width
            y0 = 40
            x1 = x0 + self.bar_width - 4
            y1 = 40
            bar_id = self.wave_canvas.create_rectangle(x0, y0, x1, y1, fill="#FF6B47", width=0)
            self.bar_ids.append(bar_id)

    def _animate_waveform(self):
        try:
            rms = self.state.live_rms
            # Amplify RMS dynamically for widget visualization
            factor = max(1.0, rms / 150.0)
            num_bars = len(self.bar_ids)
            for i in range(num_bars):
                # Ripple effect with noise
                h = int(10 + (math.sin(time.time() * 5 + i * 0.4) * factor * 5) + random.randint(0, 8))
                h = min(70, max(6, h))
                self.wave_canvas.coords(self.bar_ids[i], i * self.bar_width, 40 - h//2, i * self.bar_width + self.bar_width - 4, 40 + h//2)
        except Exception:
            pass
        self.parent.after(50, self._animate_waveform)

    def refresh(self):
        """Called by app.py poll loop to update state displays"""
        self.user_label.config(text=f"Hello, {self.state.senior_name} lah!")
        
        # State transitions indicators
        if self.state.app_state == "STANDBY":
            self.speech_prompt.config(text="SAY \"FILOS\" TO TALK", fg="#FF6B47")
            self.speech_subtext.config(text=self.state.last_response if self.state.last_response else "(FILOS is listening for your voice 24/7)", fg="#7F8C8D")
        elif self.state.app_state == "LISTENING":
            self.speech_prompt.config(text="🎤 LISTENING...", fg="#3498DB")
            self.speech_subtext.config(text="Listening to your voice...", fg="#3498DB")
        elif self.state.app_state == "THINKING":
            self.speech_prompt.config(text="⏳ THINKING...", fg="#F39C12")
            self.speech_subtext.config(text="FILOS is thinking swee swee...", fg="#F39C12")
        elif self.state.app_state == "SPEAKING":
            self.speech_prompt.config(text="🔊 FILOS", fg="#2ECC71")
            self.speech_subtext.config(text=self.state.last_response, fg="#2ECC71")

    def on_meds_click(self):
        self.show_medication_reminder(self.state.medications)

    def on_family_click(self):
        family_members = ", ".join([c["name"] for c in self.state.family_contacts])
        self.core["tts"].speak_async(f"I will call your family {family_members} immediately lah!")
        messagebox.showinfo("Call Family", f"Calling contacts: {family_members}\n(Simulating dialing via WhatsApp)")

    def on_sos_click(self):
        self.show_sos_overlay("Manual Button Press", 1.0)

    def on_music_click(self):
        self.core["tts"].speak_async("Playing your favorite song, Uncle! Relive the retro classics.")
        messagebox.showinfo("FILOS Music", "🎵 Playing: 'Di Tanjong Katong' / 'Singapore Retro Live Classics'")

    def show_medication_reminder(self, meds_list):
        if hasattr(self, 'meds_window') and self.meds_window.winfo_exists():
            return

        self.meds_window = tk.Toplevel(self.parent)
        self.meds_window.title("Medication Reminder")
        self.meds_window.geometry("600x480")
        self.meds_window.configure(bg="#FFFFFF")
        self.meds_window.transient(self.parent)
        self.meds_window.grab_set()

        # Center in parent
        self.meds_window.update_idletasks()
        w = self.meds_window.winfo_width()
        h = self.meds_window.winfo_height()
        ws = self.parent.winfo_screenwidth()
        hs = self.parent.winfo_screenheight()
        x = (ws/2) - (w/2)
        y = (hs/2) - (h/2)
        self.meds_window.geometry('%dx%d+%d+%d' % (600, 480, x, y))

        title = tk.Label(
            self.meds_window,
            text="Time for your medicine!",
            font=("Helvetica", 32, "bold"),
            fg="#FF6B47",
            bg="#FFFFFF"
        )
        title.pack(pady=(30, 10))

        sub = tk.Label(
            self.meds_window,
            text=f"Take care, {self.state.senior_name} lah:",
            font=("Helvetica", 20),
            fg="#34495E",
            bg="#FFFFFF"
        )
        sub.pack(pady=5)

        # Medication items
        med_frame = tk.Frame(self.meds_window, bg="#FFFFFF")
        med_frame.pack(pady=20, fill="both", expand=True)

        self.check_vars = {}
        for idx, med in enumerate(meds_list):
            var = tk.BooleanVar(value=med.get("taken", False))
            self.check_vars[med["name"]] = var
            
            chk = tk.Checkbutton(
                med_frame,
                text=f"{med['name']} ({med['time']})",
                variable=var,
                font=("Helvetica", 24),
                bg="#FFFFFF",
                activebackground="#FFFFFF",
                fg="#2C3E50",
                justify="left",
                anchor="w"
            )
            chk.pack(anchor="w", padx=80, pady=8)

        # Confirm Taken Button
        btn_confirm = tk.Button(
            self.meds_window,
            text="✓  I TOOK MY MEDICINE",
            font=("Helvetica", 24, "bold"),
            bg="#2ECC71",
            fg="#FFFFFF",
            relief="flat",
            bd=0,
            padx=15,
            pady=15,
            command=self._confirm_meds
        )
        btn_confirm.pack(fill="x", side="bottom")

    def _confirm_meds(self):
        for name, var in self.check_vars.items():
            if var.get():
                self.agents["medications"].mark_taken(name)
        self.meds_window.destroy()
        self.core["tts"].speak_async("Excellent job Uncle! Marked your pills as taken lah.")

    def show_sos_overlay(self, trigger_type, confidence):
        if hasattr(self, 'sos_window') and self.sos_window.winfo_exists():
            return

        self.state.is_sos_active = True
        self.sos_window = tk.Toplevel(self.parent)
        self.sos_window.title("⚠️ EMERGENCY ACTIVE")
        self.sos_window.attributes('-fullscreen', True)
        self.sos_window.configure(bg="#962D22")  # Deep Crimson Red

        self.countdown = 30
        
        # Grid/Layout setup inside screen center
        container = tk.Frame(self.sos_window, bg="#962D22")
        container.place(relx=0.5, rely=0.5, anchor="center")

        header = tk.Label(
            container,
            text="⚠️  SOS ALERT ACTIVE",
            font=("Helvetica", 54, "bold"),
            fg="#FFFFFF",
            bg="#962D22"
        )
        header.pack(pady=20)

        trigger_lbl = tk.Label(
            container,
            text=f"Trigger Sound: {trigger_type.upper()} ({confidence:.0%})",
            font=("Helvetica", 28),
            fg="#FFFFFF",
            bg="#962D22"
        )
        trigger_lbl.pack(pady=10)

        self.count_lbl = tk.Label(
            container,
            text="CALLING YOUR FAMILY IN:\n30 seconds",
            font=("Helvetica", 36),
            fg="#FFFFFF",
            bg="#962D22",
            justify="center"
        )
        self.count_lbl.pack(pady=30)

        self.num_lbl = tk.Label(
            container,
            text="30",
            font=("Helvetica", 96, "bold"),
            fg="#FFFF00",  # Bright warning yellow
            bg="#962D22"
        )
        self.num_lbl.pack()

        # Action: Cancel
        btn_cancel = tk.Button(
            container,
            text="✓  I AM OKAY — CANCEL SOS",
            font=("Helvetica", 32, "bold"),
            bg="#2ECC71",
            fg="#FFFFFF",
            activebackground="#27AE60",
            activeforeground="#FFFFFF",
            relief="flat",
            bd=0,
            padx=30,
            pady=20,
            command=self._cancel_sos
        )
        btn_cancel.pack(pady=40)

        contacts = ", ".join([c["name"] for c in self.state.family_contacts])
        contacts_lbl = tk.Label(
            container,
            text=f"Dialing contacts: {contacts}",
            font=("Helvetica", 20, "italic"),
            fg="#ECF0F1",
            bg="#962D22"
        )
        contacts_lbl.pack()

        # Active countdown loop using root.after
        self._sos_tick()

    def _sos_tick(self):
        if not hasattr(self, 'sos_window') or not self.sos_window.winfo_exists():
            return
        
        if self.countdown > 0:
            self.countdown -= 1
            self.count_lbl.config(text=f"CALLING YOUR FAMILY IN:\n{self.countdown} seconds")
            self.num_lbl.config(text=str(self.countdown))
            
            # Simulated beep sound logic playing via CLI printed markers or sound system
            print("[SOS COUNTDOWN] BEEP! Time remaining:", self.countdown)
            self.sos_window.after(1000, self._sos_tick)
        else:
            # Trigger reached 0
            self._fire_escalated_sos()

    def _cancel_sos(self):
        self.state.is_sos_active = False
        if hasattr(self, 'sos_window') and self.sos_window.winfo_exists():
            self.sos_window.destroy()
        self.core["tts"].speak_async("Alamak, thank goodness you are safe lah! SOS cancelled.")
        print("[SOS] User cancelled safely.")

    def _fire_escalated_sos(self):
        self.state.is_sos_active = False
        trigger = self.state.sos_trigger if self.state.sos_trigger else "Fallback escalation"
        self.agents["alerts"].send_sos(trigger)
        if hasattr(self, 'sos_window') and self.sos_window.winfo_exists():
            self.sos_window.destroy()
        messagebox.showwarning("SOS SENT", "SOS Alert has been sent to your family contacts via WhatsApp!")
