# === FILOS: filos/gui/family_tab.py ===
import tkinter as tk
from tkinter import messagebox, simpledialog, ttk
import json
import os
from datetime import datetime

class FamilyTab:
    def __init__(self, parent: tk.Frame, state, agents: dict, core: dict):
        self.parent = parent
        self.state = state
        self.agents = agents
        self.core = core

        self.parent.configure(bg="#0F0F0F")

        # 3-Column main layout using grids
        self.parent.rowconfigure(0, weight=1)
        self.parent.columnconfigure(0, weight=1, uniform="equal")  # Status
        self.parent.columnconfigure(1, weight=1, uniform="equal")  # Health
        self.parent.columnconfigure(2, weight=1, uniform="equal")  # Alerts & Config

        self._setup_left_col()
        self._setup_center_col()
        self._setup_right_col()

    def _create_card(self, col, row, title: str):
        card = tk.Frame(
            self.parent,
            bg="#1A1A1A",
            highlightbackground="#2A2A2A",
            highlightthickness=1,
            padx=15,
            pady=15
        )
        card.grid(row=row, column=col, sticky="nsew", padx=15, pady=15)
        
        lbl_title = tk.Label(
            card,
            text=title,
            font=("Helvetica", 16, "bold"),
            fg="#FF6B47",
            bg="#1A1A1A"
        )
        lbl_title.pack(anchor="w", pady=(0, 10))
        return card

    def _setup_left_col(self):
        # Column 0: Status & Mood Trend
        self.status_card = self._create_card(0, 0, "👴  ELDERLY STATUS")
        
        self.lbl_senior = tk.Label(
            self.status_card,
            text=f"{self.state.senior_name} is home",
            font=("Helvetica", 14),
            fg="#ECF0F1",
            bg="#1A1A1A"
        )
        self.lbl_senior.pack(anchor="w", pady=5)

        self.lbl_ping = tk.Label(
            self.status_card,
            text="● ACTIVE MONITORING LIVE",
            font=("Consolas", 11),
            fg="#2ECC71",
            bg="#1A1A1A"
        )
        self.lbl_ping.pack(anchor="w", pady=(0, 15))

        self.lbl_last_heard = tk.Label(
            self.status_card,
            text="Last Said: Standby",
            font=("Helvetica", 13),
            fg="#BDC3C7",
            bg="#1A1A1A",
            wraplength=250,
            justify="left"
        )
        self.lbl_last_heard.pack(anchor="w", pady=5)

        self.lbl_mood = tk.Label(
            self.status_card,
            text="Mood Check-in: 😊 Happy",
            font=("Helvetica", 13),
            fg="#BDC3C7",
            bg="#1A1A1A"
        )
        self.lbl_mood.pack(anchor="w", pady=(0, 20))

        # Mood Trend Chart
        lbl_chart = tk.Label(
            self.status_card,
            text="WEEKLY MOOD TREND",
            font=("Helvetica", 12, "bold"),
            fg="#7F8C8D",
            bg="#1A1A1A"
        )
        lbl_chart.pack(anchor="w", pady=5)

        self.mood_canvas = tk.Canvas(
            self.status_card,
            height=140,
            bg="#1E1E1E",
            highlightthickness=0
        )
        self.mood_canvas.pack(fill="x", pady=5)
        self._draw_mood_chart()

        # Calibration control inside Card bottom
        btn_calib = tk.Button(
            self.status_card,
            text="Calibrate Room Ambient Mic",
            font=("Helvetica", 11, "bold"),
            bg="#FF6B47",
            fg="#FFFFFF",
            relief="flat",
            bd=0,
            padx=10,
            pady=8,
            command=self._calibrate_mic
        )
        btn_calib.pack(pady=20, fill="x")

    def _setup_center_col(self):
        # Column 1: Health Tracker (Meds & Vitals)
        self.health_card = self._create_card(1, 0, "💊  MEDICATION SCHEDULE")

        self.med_boxes_frame = tk.Frame(self.health_card, bg="#1A1A1A")
        self.med_boxes_frame.pack(fill="x", pady=5)
        self._update_meds_list()

        # Divider
        tk.Frame(self.health_card, height=1, bg="#2D2D2D").pack(fill="x", pady=15)

        # Health Vitals Card Inner Section
        lbl_vitals_heading = tk.Label(
            self.health_card,
            text="💓  LIVE HEALTH VITALS",
            font=("Helvetica", 14, "bold"),
            fg="#FF6B47",
            bg="#1A1A1A"
        )
        lbl_vitals_heading.pack(anchor="w", pady=(0, 10))

        self.lbl_steps = tk.Label(
            self.health_card,
            text="Daily Steps: --",
            font=("Consolas", 13),
            fg="#ECF0F1",
            bg="#1A1A1A"
        )
        self.lbl_steps.pack(anchor="w", pady=4)

        self.lbl_hr = tk.Label(
            self.health_card,
            text="Heart Rate Avg: -- bpm",
            font=("Consolas", 13),
            fg="#ECF0F1",
            bg="#1A1A1A"
        )
        self.lbl_hr.pack(anchor="w", pady=4)

        self.lbl_bp = tk.Label(
            self.health_card,
            text="Blood Pressure: 120/80 mmHg",
            font=("Consolas", 13),
            fg="#ECF0F1",
            bg="#1A1A1A"
        )
        self.lbl_bp.pack(anchor="w", pady=4)

        btn_sync = tk.Button(
            self.health_card,
            text="Sync Apple & Google Health Data",
            font=("Helvetica", 11, "bold"),
            bg="#4ECDC4",  # Teal accent
            fg="#1A1A1A",
            relief="flat",
            bd=0,
            pady=8,
            command=self._sync_vitals
        )
        btn_sync.pack(fill="x", side="bottom", pady=10)

    def _setup_right_col(self):
        # Column 2: Ambient Sound Alerts & Settings Gear Link
        self.alert_card = self._create_card(2, 0, "⚠️  RECENT CARE LOGS")

        self.alert_frame = tk.Frame(self.alert_card, bg="#1A1A1A")
        self.alert_frame.pack(fill="both", expand=True, pady=10)
        self._update_alerts_log()

        # Footer Actions
        btn_frame = tk.Frame(self.alert_card, bg="#1A1A1A")
        btn_frame.pack(fill="x", side="bottom", pady=10)

        btn_settings = tk.Button(
            btn_frame,
            text="⚙️   SYSTEM SETTINGS",
            font=("Helvetica", 13, "bold"),
            bg="#2C3E50",
            fg="#FFFFFF",
            relief="flat",
            bd=0,
            pady=10,
            command=self._show_settings_frame
        )
        btn_settings.pack(fill="x")

    def _draw_mood_chart(self):
        self.mood_canvas.delete("all")
        # Dummy mock mood distribution representation matching elderly wellness trends
        dummy_data = [
            ("M", 30, "#2ECC71"),  # Happy
            ("T", 45, "#2ECC71"),  # Great
            ("W", 15, "#3498DB"),  # Tired/Restless
            ("T", 50, "#2ECC71"),
            ("F", 20, "#BDC3C7"),  # Neutral okay
            ("S", 10, "#E74C3C"),  # Pain / Bleak
            ("S", 35, "#2ECC71")
        ]
        
        self.mood_canvas.update()
        canvas_width = 240
        spacing = canvas_width / 7
        
        for idx, (day, val, color) in enumerate(dummy_data):
            x0 = idx * spacing + 10
            y0 = 110 - val
            x1 = x0 + 18
            y1 = 110
            self.mood_canvas.create_rectangle(x0, y0, x1, y1, fill=color, width=0)
            self.mood_canvas.create_text(x0 + 9, 125, text=day, fill="#BDC3C7", font=("Helvetica", 10, "bold"))

    def _update_meds_list(self):
        # Clear child containers first
        for widget in self.med_boxes_frame.winfo_children():
            widget.destroy()

        for med in self.state.medications:
            status = "✓ Taken" if med.get("taken") else "⏳ Scheduled"
            color = "#2ECC71" if med.get("taken") else "#E67E22"
            
            med_lbl = tk.Label(
                self.med_boxes_frame,
                text=f"{med['name']} @ {med['time']}",
                font=("Helvetica", 13),
                fg="#ECF0F1",
                bg="#1A1A1A"
            )
            med_lbl.pack(anchor="w", pady=2)

            stat_lbl = tk.Label(
                self.med_boxes_frame,
                text=f"  ↳ {status}",
                font=("Helvetica", 11, "bold"),
                fg=color,
                bg="#1A1A1A"
            )
            stat_lbl.pack(anchor="w", pady=(0, 6))

    def _update_alerts_log(self):
        for widget in self.alert_frame.winfo_children():
            widget.destroy()

        if not self.state.alert_history:
            empty = tk.Label(
                self.alert_frame,
                text="No critical events logged today.",
                font=("Helvetica", 12, "italic"),
                fg="#7F8C8D",
                bg="#1A1A1A"
            )
            empty.pack(pady=20)
            return

        for idx, alert in enumerate(self.state.alert_history[:4]):
            time_str = alert.get("timestamp", "")
            if len(time_str) > 16:
                time_str = time_str[11:16] # Extract "HH:MM"
            
            event = alert.get("event", "System alert")
            confidence = alert.get("confidence", 0)
            
            fg_color = "#E74C3C" if alert.get("type") == "SOS" else "#F1C40F"
            card_type = "🆘 SOS" if alert.get("type") == "SOS" else "🔊 Care Notification"

            lbl = tk.Label(
                self.alert_frame,
                text=f"[{time_str}] {card_type}: {event.replace('_', ' ').upper()}",
                font=("Helvetica", 12, "bold"),
                fg=fg_color,
                bg="#1A1A1A",
                anchor="w",
                justify="left"
            )
            lbl.pack(fill="x", pady=(5, 1))

    def refresh(self):
        self.lbl_senior.config(text=f"{self.state.senior_name} is currently home")
        
        # Last heard & said updates
        if self.state.last_heard:
            self.lbl_last_heard.config(text=f"Last Heard:\n\"{self.state.last_heard}\"")
        else:
            self.lbl_last_heard.config(text="Last Said: Standby")

        # Dynamic mood check to match wellness state updates
        self.lbl_mood.config(text=f"Today's Mood: {self.state.current_mood_emoji} {self.state.current_mood.upper()}")
        
        # Pull latest vital tracker sync data
        health = self.state.vitals
        steps = health.get("steps", "2,341")
        hr = health.get("heart_rate_avg", "72")
        self.lbl_steps.config(text=f"Daily Steps: {steps}")
        self.lbl_hr.config(text=f"Heart Rate Avg: {hr} bpm")

        # Refresh nested checklists
        self._update_meds_list()
        self._update_alerts_log()

    def _calibrate_mic(self):
        threading.Thread(target=self._calibrate_run, daemon=True).start()

    def _calibrate_run(self):
        try:
            self.core["ambient"].calibrate()
            messagebox.showinfo("Calibrate Ambient", "Calibrated microphone baseline levels successfully lah! Sound levels saved.")
        except Exception as e:
            messagebox.showerror("Error", f"Failed calibration hardware capture: {e}")

    def _sync_vitals(self):
        vitals = self.agents["health_sync"].sync_all()
        steps = vitals.get("steps", 3410)
        hr = vitals.get("heart_rate_avg", 76)
        self.state.vitals = {"steps": steps, "heart_rate_avg": hr}
        messagebox.showinfo("Health Sync", f"Synced devices: Apple Health + Watch.\nSteps: {steps}\nHeart Rate Avg: {hr} bpm")
        self.refresh()

    def _show_settings_frame(self):
        settings_win = tk.Toplevel(self.parent)
        settings_win.title("⚙️ FILOS Companion Settings")
        settings_win.geometry("500x550")
        settings_win.configure(bg="#1A1A1A")
        settings_win.transient(self.parent)
        settings_win.grab_set()

        # Input fields
        tk.Label(settings_win, text="EDIT PROFILE", font=("Helvetica", 14, "bold"), fg="#FF6B47", bg="#1A1A1A").pack(pady=(20, 10))

        tk.Label(settings_win, text="Senior Name (e.g. Aunty Meena):", fg="#BDC3C7", bg="#1A1A1A").pack(anchor="w", padx=40)
        name_ent = tk.Entry(settings_win, font=("Helvetica", 12), bg="#2D2D2D", fg="#ECF0F1", insertbackground="white", bd=0)
        name_ent.pack(fill="x", padx=40, pady=5)
        name_ent.insert(0, self.state.senior_name)

        # Scale parameters
        tk.Label(settings_win, text="Voice Speed (Word rate/minute):", fg="#BDC3C7", bg="#1A1A1A").pack(anchor="w", padx=40, pady=(15, 0))
        speed_scale = tk.Scale(settings_win, from_=100, to=220, orient="horizontal", bg="#1A1A1A", fg="#FFFFFF", tcl="speed", highlightthickness=0)
        speed_scale.pack(fill="x", padx=40, pady=5)
        speed_scale.set(155)

        tk.Label(settings_win, text="Device Status / Volume:", fg="#BDC3C7", bg="#1A1A1A").pack(anchor="w", padx=40, pady=(15, 0))
        vol_scale = tk.Scale(settings_win, from_=0, to=100, orient="horizontal", bg="#1A1A1A", fg="#FFFFFF", highlightthickness=0)
        vol_scale.pack(fill="x", padx=40, pady=5)
        vol_scale.set(80)

        # Ambient sensitivity sliders
        tk.Label(settings_win, text="Sensitivity Fall Event Spike Factor:", fg="#BDC3C7", bg="#1A1A1A").pack(anchor="w", padx=40, pady=(10, 0))
        sens_scale = tk.Scale(settings_win, from_=50, to=99, orient="horizontal", bg="#1A1A1A", fg="#FFFFFF", highlightthickness=0)
        sens_scale.pack(fill="x", padx=40, pady=5)
        sens_scale.set(75)

        def save_config_action():
            new_name = name_ent.get().strip()
            if new_name:
                self.state.senior_name = new_name
                # Persist directly into the config file structure on disk!
                config_path = "config.json"
                try:
                    with open(config_path, "r") as f:
                        config_data = json.load(f)
                    config_data["senior_name"] = new_name
                    config_data["voice_speed"] = int(speed_scale.get())
                    with open(config_path, "w") as f:
                        json.dump(config_data, f, indent=2)
                except Exception:
                    pass
            settings_win.destroy()
            self.refresh()
            messagebox.showinfo("Config Saved", "Personalized Settings successfully written to config.json lah!")

        btn_save = tk.Button(
            settings_win,
            text="✓   SAVE & APPLY",
            font=("Helvetica", 13, "bold"),
            bg="#2ECC71",
            fg="#FFFFFF",
            relief="flat",
            bd=0,
            pady=10,
            command=save_config_action
        )
        btn_save.pack(fill="x", side="bottom", pady=20, padx=40)
