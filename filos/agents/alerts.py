# === FILOS: filos/agents/alerts.py ===
"""
Family alert agent. Simulates WhatsApp/Telegram.

TO MAKE REAL (WhatsApp via Twilio):
  pip install twilio
  from twilio.rest import Client
  Client(SID, TOKEN).messages.create(
      from_="whatsapp:+14155238886",
      to=f"whatsapp:{number}",
      body=message
  )

TO MAKE REAL (Telegram):
  pip install python-telegram-bot
  import asyncio
  from telegram import Bot
  asyncio.run(Bot(TOKEN).send_message(chat_id=CHAT_ID, text=message))
"""
import json, time
from datetime import datetime

class AlertAgent:
    def __init__(self, config: dict):
        self.contacts = config.get("family_contacts", [])
        self.senior_name = config.get("senior_name", "the senior")
        self._alert_log = []

    def _send(self, message: str, alert_type: str):
        entry = {
            "type": alert_type,
            "message": message,
            "timestamp": datetime.now().isoformat(),
            "contacts_notified": [c["name"] for c in self.contacts]
        }
        self._alert_log.append(entry)
        with open("alerts_log.jsonl", "a") as f:
            f.write(json.dumps(entry) + "\n")

        print(f"\n{'='*60}")
        print(f"[ALERT SENT — {alert_type.upper()}]")
        print(f"Message: {message}")
        for c in self.contacts:
            print(f"  → WhatsApp to {c['name']} ({c['number']})")
        print(f"{'='*60}\n")
        # TODO: replace prints above with real Twilio/Telegram calls

    def send_sos(self, trigger: str):
        msg = (f"🆘 SOS ALERT — {self.senior_name}\n"
               f"Trigger: {trigger}\n"
               f"Time: {datetime.now().strftime('%H:%M, %d %b %Y')}\n"
               f"Please check on them immediately!")
        self._send(msg, "SOS")

    def send_ambient_alert(self, event: str, confidence: float):
        labels = {
            "glass_breaking": "Glass breaking sound detected",
            "fall_impact": "Possible fall detected",
            "loud_thud": "Loud thud detected",
            "scream_or_shout": "Shouting or scream detected",
            "smoke_alarm_beep": "Smoke alarm detected",
            "prolonged_silence": "No activity detected for over an hour",
        }
        desc = labels.get(event, event)
        msg = (f"⚠️ CARE ALERT — {self.senior_name}\n"
               f"{desc} (confidence: {confidence:.0%})\n"
               f"Time: {datetime.now().strftime('%H:%M, %d %b %Y')}\n"
               f"Please check in with them.")
        self._send(msg, "ambient_" + event)

    def send_medication_missed(self, med_name: str):
        msg = (f"💊 MEDICATION ALERT — {self.senior_name}\n"
               f"May have missed: {med_name}\n"
               f"Time: {datetime.now().strftime('%H:%M, %d %b %Y')}")
        self._send(msg, "medication_missed")

    def send_wellness_update(self, mood: str, note: str = ""):
        msg = (f"💚 WELLNESS UPDATE — {self.senior_name}\n"
               f"Mood: {mood}\n"
               f"{note}\n"
               f"Time: {datetime.now().strftime('%H:%M, %d %b %Y')}")
        self._send(msg, "wellness")

    def get_log(self) -> list:
        return list(reversed(self._alert_log[-20:]))
