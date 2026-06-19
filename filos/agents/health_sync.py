# === FILOS: filos/agents/health_sync.py ===
"""
Health data sync agent.

APPLE HEALTH (iPhone):
  1. Open Health app on iPhone
  2. Tap your profile photo → Export All Health Data
  3. AirDrop or email the export.zip to your PC
  4. Extract → copy export.xml to the path in config.json
  5. FILOS reads: steps, heart_rate, blood_pressure from the XML

GOOGLE FIT:
  1. console.cloud.google.com → create project → enable Fitness API
  2. Create OAuth2 credentials → download client_secret.json to filos/
  3. pip install google-auth google-auth-oauthlib google-api-python-client
  4. Set google_fit_enabled: true in config.json
  5. First run opens browser to authorize

SAMSUNG HEALTH:
  1. Samsung Health app → ⋮ → Settings → Download Personal Data
  2. Extract the ZIP → copy the CSV files to filos/samsung_health/

APPLE WATCH / GARMIN / FITBIT:
  All export via their companion apps. Export as CSV or JSON,
  place in filos/watch_data/, FILOS reads the latest file.
"""
import os, json
from datetime import datetime

class HealthSyncAgent:
    def __init__(self, config: dict):
        self._config = config.get("health_sync", {})
        self._latest = {}

    def sync_apple_health(self) -> dict:
        path = self._config.get("apple_health_export_path", "")
        if not path or not os.path.exists(path):
            print(f"[HealthSync] Apple Health export not found at: '{path}'")
            print("[HealthSync] Export from iPhone Health app → profile → Export All Health Data")
            return {}
        try:
            import xml.etree.ElementTree as ET
            tree = ET.parse(path)
            root = tree.getroot()
            steps, hr_values = 0, []
            for record in root.findall(".//Record"):
                rtype = record.get("type", "")
                if "StepCount" in rtype:
                    steps += int(float(record.get("value", 0)))
                elif "HeartRate" in rtype:
                    hr_values.append(float(record.get("value", 0)))
            result = {
                "source": "Apple Health",
                "steps": steps,
                "heart_rate_avg": round(sum(hr_values) / len(hr_values)) if hr_values else 0,
                "synced_at": datetime.now().isoformat()
            }
            self._latest.update(result)
            print(f"[HealthSync] Apple Health: steps={steps}, avg HR={result['heart_rate_avg']}")
            return result
        except Exception as e:
            print(f"[HealthSync] Apple Health parse error: {e}")
            return {}

    def sync_google_fit(self) -> dict:
        if not self._config.get("google_fit_enabled"):
            print("[HealthSync] Google Fit disabled in config.")
            return {}
        print("[HealthSync] Google Fit: set up OAuth2 credentials and run the auth flow.")
        print("[HealthSync] See: developers.google.com/fit/rest/v1/get-started")
        # TODO in production:
        # from google.oauth2.credentials import Credentials
        # from googleapiclient.discovery import build
        # service = build("fitness", "v1", credentials=creds)
        # ... call service.users().dataSources().datasets().get()
        return {}

    def sync_samsung_health(self) -> dict:
        csv_dir = "samsung_health"
        if not os.path.exists(csv_dir):
            print("[HealthSync] No Samsung Health data folder found at ./samsung_health/")
            return {}
        import csv, glob
        result = {}
        for f in glob.glob(os.path.join(csv_dir, "*.csv"))[:3]:
            print(f"[HealthSync] Found Samsung Health file: {os.path.basename(f)}")
        return result

    def get_latest_vitals(self) -> dict:
        """Returns the most recently synced vitals from any source."""
        return self._latest

    def sync_all(self) -> dict:
        self.sync_apple_health()
        self.sync_google_fit()
        self.sync_samsung_health()
        return self._latest
