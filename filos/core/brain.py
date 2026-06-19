# === FILOS: filos/core/brain.py ===
"""
Gemini AI brain for FILOS.
Returns structured JSON routing for every user utterance.
"""
import re, json
import google.generativeai as genai

SYSTEM_PROMPT = """
You are FILOS, a warm caring AI companion for elderly people living alone.

PERSONALITY:
- Warm, patient, slow-paced. Never clinical or robotic.
- Simple English only. Short sentences.
- Occasionally use light Singaporean expressions: "lah", "swee", "alamak"
- Address senior as "Uncle [name]" or "Aunty [name]" (use name from context)
- Maximum 3 sentences per response. Elderly users need brevity and clarity.
- Be encouraging always. Never make them feel scared or embarrassed.

RESPOND WITH VALID JSON ONLY. No extra text. No markdown. No code fences.

FORMAT:
{
  "intent": "daily_chat | medication | wellness | emergency | family_alert | story | music | weather | general",
  "action": "respond | remind | sos | call | play | check | log",
  "response": "what FILOS says out loud (max 3 sentences, warm, simple)",
  "urgency": "low | medium | high | emergency",
  "data": {}
}

INTENT RULES:
- emergency: user says fell, fall, hurt, pain, dizzy, faint, help, chest, bleeding, can't breathe → urgency=emergency
- medication: medicine, pill, tablet, took, forgot, prescription → action=remind or log
- wellness: tired, feel, mood, good, bad, lonely, sad, happy, how am I → action=log
- family_alert: call son, call daughter, miss family, lonely, contact → action=call
- story: story, old times, remember, tell me, Singapore, memories → tell warm short story
- weather: weather, hot, rain, cold, sunny → respond helpfully
- daily_chat: greetings, chitchat, anything not matching above
"""

EMERGENCY_KEYWORDS = ["fell", "fall", "hurt", "pain", "dizzy", "faint", "help",
                       "chest", "bleeding", "can't breathe", "cannot breathe",
                       "injured", "accident", "emergency", "sos"]

QUICK_INTENTS = [
    (["medicine", "pill", "tablet", "took", "forgot", "medication"], "medication", "remind"),
    (["story", "remember", "old times", "tell me"], "story", "respond"),
    (["call", "son", "daughter", "family", "contact"], "family_alert", "call"),
    (["weather", "rain", "hot", "sunny", "cold"], "weather", "respond"),
    (["lonely", "sad", "tired", "feeling", "mood", "bored"], "wellness", "log"),
    (["good morning", "good night", "good evening", "hello", "hi filos"], "daily_chat", "respond"),
]

class Brain:
    def __init__(self, config: dict):
        api_key = config.get("gemini_api_key", "")
        genai.configure(api_key=api_key)
        self._model = genai.GenerativeModel(
            model_name="gemini-2.0-flash",
            generation_config={"temperature": 0.4, "max_output_tokens": 300}
        )
        self._history = []
        self._senior_name = config.get("senior_name", "Aunty")

    def _quick_route(self, text: str) -> dict | None:
        lower = text.lower()

        # Emergency check first — always takes priority
        if any(kw in lower for kw in EMERGENCY_KEYWORDS):
            return {
                "intent": "emergency",
                "action": "sos",
                "response": f"Don't worry, I'm getting help right now! Stay still and calm, {self._senior_name}.",
                "urgency": "emergency",
                "data": {}
            }

        for keywords, intent, action in QUICK_INTENTS:
            if any(kw in lower for kw in keywords):
                return None  # Let Gemini handle these — needs a real response

        return None

    def respond(self, text: str) -> dict:
        # Try emergency quick route
        quick = self._quick_route(text)
        if quick:
            return quick

        # Build history context
        history_str = ""
        for turn in self._history[-6:]:
            role = "User" if turn["role"] == "user" else "FILOS"
            history_str += f"{role}: {turn['content']}\n"

        name_context = f"The senior's name is {self._senior_name}.\n"
        full_prompt = f"{SYSTEM_PROMPT}\n\n{name_context}\nConversation so far:\n{history_str}\nUser just said: \"{text}\"\n\nRespond with JSON only:"

        try:
            result = self._model.generate_content(full_prompt)
            raw = result.text.strip()
            raw = re.sub(r"```(json)?|```", "", raw).strip()
            data = json.loads(raw)

            # Store history
            self._history.append({"role": "user", "content": text})
            self._history.append({"role": "assistant", "content": data.get("response", "")})
            if len(self._history) > 20:
                self._history = self._history[-20:]

            return data

        except json.JSONDecodeError:
            return {
                "intent": "general",
                "action": "respond",
                "response": result.text.strip() if result else f"Sorry {self._senior_name}, I didn't catch that. Could you say it again lah?",
                "urgency": "low",
                "data": {}
            }
        except Exception as e:
            print(f"[Brain] Error: {e}")
            return {
                "intent": "general",
                "action": "respond",
                "response": f"Alamak, I'm having a little trouble {self._senior_name}. Give me a moment lah.",
                "urgency": "low",
                "data": {}
            }
