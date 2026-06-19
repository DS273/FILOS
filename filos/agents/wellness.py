# === FILOS: filos/agents/wellness.py ===
import json
from datetime import datetime
from collections import defaultdict

MOOD_EMOJI = {
    "happy": "😊", "good": "😊", "great": "😄",
    "okay": "😐", "fine": "😐", "neutral": "😐",
    "tired": "😴", "sad": "😢", "lonely": "😔",
    "pain": "😣", "sick": "🤒", "anxious": "😟"
}

class WellnessAgent:
    def __init__(self):
        self._log = []  # {"time", "mood", "note", "vitals"}
        self._vitals = {}  # latest: bp, heart_rate, steps, weight

    def log_mood(self, mood: str, note: str = ""):
        entry = {
            "time": datetime.now().isoformat(),
            "mood": mood.lower(),
            "emoji": MOOD_EMOJI.get(mood.lower(), "😐"),
            "note": note
        }
        self._log.append(entry)
        with open("wellness_log.jsonl", "a") as f:
            f.write(json.dumps(entry) + "\n")

    def log_vitals(self, bp: str = "", heart_rate: int = 0, steps: int = 0, weight: float = 0.0):
        self._vitals = {
            "bp": bp,
            "heart_rate": heart_rate,
            "steps": steps,
            "weight": weight,
            "recorded_at": datetime.now().isoformat()
        }
        with open("wellness_log.jsonl", "a") as f:
            f.write(json.dumps({"type": "vitals", **self._vitals}) + "\n")

    def get_latest_mood(self) -> dict:
        today_entries = [e for e in self._log if e["time"].startswith(datetime.now().strftime("%Y-%m-%d"))]
        return today_entries[-1] if today_entries else {"mood": "unknown", "emoji": "❓", "note": ""}

    def get_today_summary(self) -> dict:
        today = datetime.now().strftime("%Y-%m-%d")
        today_moods = [e for e in self._log if e["time"].startswith(today)]
        return {
            "date": today,
            "check_ins": len(today_moods),
            "moods": [e["mood"] for e in today_moods],
            "latest_mood": today_moods[-1] if today_moods else None,
            "vitals": self._vitals
        }

    def get_weekly_trend(self) -> list:
        """Return last 7 days of mood entries, grouped by date."""
        from collections import defaultdict
        from datetime import timedelta
        today = datetime.now().date()
        days = [(today - timedelta(days=i)).isoformat() for i in range(6, -1, -1)]
        by_day = defaultdict(list)
        for e in self._log:
            day = e["time"][:10]
            by_day[day].append(e["mood"])
        return [{"date": d, "moods": by_day.get(d, [])} for d in days]
