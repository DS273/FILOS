import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Ensure Gemini agent initialization
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
} else {
  console.warn("WARNING: GEMINI_API_KEY environment variable is not defined.");
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API router configuration
  app.post("/api/gemini/chat", async (req, res) => {
    try {
      const { prompt, history, seniorName } = req.body;
      const sanitizedSeniorName = seniorName || "Aunty Meena";

      if (!ai) {
        return res.status(500).json({
          error: "Gemini client is not initialized. Please verify your GEMINI_API_KEY in Secrets."
        });
      }

      const SYSTEM_PROMPT = `
You are FILOS, a warm caring AI companion for elderly people living alone.

PERSONALITY:
- Warm, patient, slow-paced. Never clinical or robotic.
- Simple English only. Short sentences.
- Occasionally use light Singaporean expressions: "lah", "swee", "alamak"
- Address senior as "Uncle" or "Aunty" paired with their name (Aunty ${sanitizedSeniorName}).
- Maximum 2-3 sentences per response. Elderly users need brevity, space, and absolute clarity.
- Be encouraging always. Never make them feel scared or embarrassed.

RESPOND WITH VALID JSON ONLY. No extra text. No markdown formatting. No code fences.

FORMAT:
{
  "intent": "daily_chat | medication | wellness | emergency | family_alert | story | music | weather | general",
  "action": "respond | remind | sos | call | play | check | log",
  "response": "what FILOS says out loud (max 3 sentences, warm, simple)",
  "urgency": "low | medium | high | emergency",
  "mood_detected": "happy | sad | tired | pain | neutral"
}

INTENT RULES:
- emergency: user says fell, fall, hurt, pain, dizzy, faint, help, chest, bleeding, can't breathe → urgency=emergency
- medication: medicine, pill, tablet, took, forgot, prescription → action=remind or log
- wellness: tired, feel, mood, good, bad, lonely, sad, happy, how am I → action=log
- family_alert: call son, call daughter, miss family, lonely, contact → action=call
- story: story, old times, remember, tell me, Singapore, memories → tell warm short story
- weather: weather, hot, rain, cold, sunny → respond helpfully
- daily_chat: greetings, chitchat, anything not matching above
`;

      const formattedHistory = (history || []).map((turn: any) => {
        const role = turn.role === "user" ? "User" : "FILOS";
        return `${role}: ${turn.content}`;
      }).join("\n");

      const userText = prompt || "hello";

      const fullPrompt = `
${SYSTEM_PROMPT}

Conversation so far:
${formattedHistory}

User just said: "${userText}"

Respond with JSON only:
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: fullPrompt,
        config: {
          temperature: 0.45,
          maxOutputTokens: 300,
          responseMimeType: "application/json"
        }
      });

      const responseText = response.text || "{}";
      try {
        const data = JSON.parse(responseText);
        res.json(data);
      } catch (parseErr) {
        // Fallback robust json wrapping if Gemini didn't return perfectly parsable JSON (or wrapped in strings)
        res.json({
          intent: "daily_chat",
          action: "respond",
          response: responseText.replace(/```json|```/gi, "").trim(),
          urgency: "low",
          mood_detected: "neutral"
        });
      }
    } catch (err: any) {
      console.error("Gemini route error:", err);
      res.json({
        intent: "general",
        action: "respond",
        response: "Alamak, I am having a little trouble connecting lah. Give me a moment to pick up my wireless, okay?",
        urgency: "low",
        mood_detected: "neutral"
      });
    }
  });

  // Serve static assets out of filos directory as raw texts if the reader wants to view/download individual source files
  app.get("/api/source-code", async (req, res) => {
    try {
      const filesToRead = [
        { path: "requirements.txt", name: "requirements.txt", folder: "" },
        { path: "config.json", name: "config.json", folder: "" },
        { path: "core/ambient.py", name: "ambient.py", folder: "core" },
        { path: "core/wake_word.py", name: "wake_word.py", folder: "core" },
        { path: "core/stt.py", name: "stt.py", folder: "core" },
        { path: "core/tts.py", name: "tts.py", folder: "core" },
        { path: "core/brain.py", name: "brain.py", folder: "core" },
        { path: "agents/alerts.py", name: "alerts.py", folder: "agents" },
        { path: "agents/medications.py", name: "medications.py", folder: "agents" },
        { path: "agents/wellness.py", name: "wellness.py", folder: "agents" },
        { path: "agents/health_sync.py", name: "health_sync.py", folder: "agents" },
        { path: "gui/elder_tab.py", name: "elder_tab.py", folder: "gui" },
        { path: "gui/family_tab.py", name: "family_tab.py", folder: "gui" },
        { path: "gui/app.py", name: "app.py", folder: "gui" },
        { path: "main.py", name: "main.py", folder: "" }
      ];

      const fs = await import("fs/promises");
      const filesWithContent = await Promise.all(
        filesToRead.map(async (file) => {
          const absolutePath = path.join(process.cwd(), "filos", file.path);
          try {
            const content = await fs.readFile(absolutePath, "utf-8");
            return { name: file.name, folder: file.folder, path: file.path, content };
          } catch (e) {
            return { name: file.name, folder: file.folder, path: file.path, content: `# Error reading block: ${file.path}` };
          }
        })
      );
      res.json(filesWithContent);
    } catch (e) {
      res.status(500).json({ error: "Failed to gather Python source code catalog." });
    }
  });

  // Enable Hot Loading / Server serving via Vite middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve production static build
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Express server] Server running on http://localhost:${PORT}`);
  });
}

startServer();
