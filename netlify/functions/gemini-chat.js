// =====================================================
// FILOS — Netlify Function: /api/gemini/chat
// =====================================================
// This serverless function replaces the Express route
// in server.ts, calling the Gemini AI API securely
// from the server side (API key never exposed to browser).
//
// Invoked via: POST /api/gemini/chat
// (netlify.toml redirects that path to this function)

exports.handler = async (event) => {
  // Only accept POST
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Method Not Allowed" }),
    };
  }

  const CORS_HEADERS = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
  };

  try {
    const body = JSON.parse(event.body || "{}");
    const { prompt, history, seniorName } = body;
    const sanitizedName = (seniorName || "Aunty Meena").trim();

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return {
        statusCode: 500,
        headers: CORS_HEADERS,
        body: JSON.stringify({
          intent: "general",
          action: "respond",
          response:
            "Alamak! My connection is not set up properly lah. Please add the GEMINI_API_KEY in Netlify settings.",
          urgency: "low",
          mood_detected: "neutral",
        }),
      };
    }

    // Build the system prompt (mirrors server.ts)
    const SYSTEM_PROMPT = `
You are FILOS, a warm caring AI companion for elderly people living alone.

PERSONALITY:
- Warm, patient, slow-paced. Never clinical or robotic.
- Simple English only. Short sentences.
- Occasionally use light Singaporean expressions: "lah", "swee", "alamak"
- Address senior as "Uncle" or "Aunty" paired with their name (Aunty ${sanitizedName}).
- Maximum 2-3 sentences per response. Elderly users need brevity and absolute clarity.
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
- wellness: tired, feel, mood, good, bad, lonely, sad, happy → action=log
- family_alert: call son, call daughter, miss family, lonely, contact → action=call
- story: story, old times, remember, tell me, Singapore, memories → tell warm short story
- weather: weather, hot, rain, cold, sunny → respond helpfully
- daily_chat: greetings, chitchat, anything not matching above
`.trim();

    const formattedHistory = (history || [])
      .map((turn) => {
        const role = turn.role === "user" ? "User" : "FILOS";
        return `${role}: ${turn.content}`;
      })
      .join("\n");

    const userText = (prompt || "hello").trim();

    const fullPrompt = `${SYSTEM_PROMPT}\n\nConversation so far:\n${formattedHistory}\n\nUser just said: "${userText}"\n\nRespond with JSON only:`;

    // Call Gemini REST API (gemini-2.0-flash)
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: fullPrompt }] }],
          generationConfig: {
            temperature: 0.45,
            maxOutputTokens: 300,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      console.error("Gemini API error:", geminiRes.status, errText);
      throw new Error(`Gemini API returned ${geminiRes.status}`);
    }

    const geminiData = await geminiRes.json();
    const responseText =
      geminiData.candidates?.[0]?.content?.parts?.[0]?.text || "{}";

    // Parse JSON response from Gemini
    let parsed;
    try {
      const clean = responseText.replace(/```json|```/gi, "").trim();
      parsed = JSON.parse(clean);
    } catch {
      // Gemini returned plain text — wrap it
      parsed = {
        intent: "daily_chat",
        action: "respond",
        response: responseText.trim(),
        urgency: "low",
        mood_detected: "neutral",
      };
    }

    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify(parsed),
    };
  } catch (err) {
    console.error("gemini-chat function error:", err);
    return {
      statusCode: 200,        // Return 200 so the UI handles it gracefully
      headers: CORS_HEADERS,
      body: JSON.stringify({
        intent: "general",
        action: "respond",
        response:
          "Alamak, I am having a little trouble connecting lah. Give me a moment, okay?",
        urgency: "low",
        mood_detected: "neutral",
      }),
    };
  }
};
