# === FILOS: filos/agents/medications.py ===
import json, threading
from datetime import datetime, time as dtime

class MedicationAgent:
    def __init__(self, config: dict):
        self._schedule = [dict(m) for m in config.get("medications", [])]
        self._last_reset = datetime.now().date()
        # Start midnight reset thread
        threading.Thread(target=self._midnight_loop, daemon=True).start()

    def _midnight_loop(self):
        import time
        while True:
            now = datetime.now()
            today = now.date()
            if today != self._last_reset:
                self.reset_daily()
                self._last_reset = today
            time.sleep(60)

    def reset_daily(self):
        for m in self._schedule:
            m["taken"] = False
        print("[Medications] Daily reset complete.")

    def get_schedule(self) -> list:
        return list(self._schedule)

    def check_due(self) -> list:
        """Return overdue medications that haven't been taken."""
        now = datetime.now()
        due = []
        for med in self._schedule:
            if med.get("taken"):
                continue
            h, m = map(int, med["time"].split(":"))
            sched_time = datetime.now().replace(hour=h, minute=m, second=0, microsecond=0)
            if now >= sched_time:
                due.append(med)
        return due

    def mark_taken(self, med_name: str):
        med_name_lower = med_name.lower()
        for med in self._schedule:
            if med_name_lower in med["name"].lower():
                med["taken"] = True
                self._save_log(med["name"], "taken")
                print(f"[Medications] Marked taken: {med['name']}")
                return True
        return False

    def mark_all_taken(self):
        for med in self._schedule:
            med["taken"] = True

    def missed_count(self) -> int:
        now = datetime.now()
        missed = 0
        for med in self._schedule:
            if med.get("taken"):
                continue
            h, m = map(int, med["time"].split(":"))
            sched_time = datetime.now().replace(hour=h, minute=m, second=0, microsecond=0)
            # Only count as missed if > 30 mins overdue
            if (now - sched_time).total_seconds() > 1800:
                missed += 1
        return missed

    def _save_log(self, name: str, status: str):
        entry = {"med": name, "status": status, "timestamp": datetime.now().isoformat()}
        with open("medication_log.jsonl", "a") as f:
            f.write(json.dumps(entry) + "\n")
