/**
 * Optional Vision AI Adapter (Gemini Vision or OpenAI Vision)
 * -----------------------------------------------------------
 * Strictly enforces DatePe's fairness rules in the system prompt:
 *  - Evaluates ONLY photographic presentation, lighting, framing, expression,
 *    background, authenticity, and safety.
 *  - Explicitly forbids rating looks, attractiveness, age, gender, skin tone,
 *    or doing face recognition / identity claims.
 *  - Returns structured JSON that is ALWAYS validated and reconciled by ruleEngine.js.
 */

const VISION_PROMPT = `You are a photography coach and trust-and-safety reviewer for a dating app called DatePe.
Analyze the uploaded profile photo STRICTLY on photographic presentation and usability — NEVER rate or comment on physical attractiveness, facial features, gender, age, ethnicity, skin tone, body type, or identity. Do NOT attempt face recognition or guess who the person is.

Return ONLY valid JSON (no markdown fences) matching this exact schema:
{
  "scores": {
    "faceVisibility": <number 0-10>,
    "lightingAndClarity": <number 0-10>,
    "expressionEyeContact": <number 0-10>,
    "poseAndFraming": <number 0-10>,
    "backgroundQuality": <number 0-10>,
    "authenticity": <number 0-10>
  },
  "flags": {
    "hasSunglasses": <boolean>,
    "isFaceCovered": <boolean>,
    "isGroupPhoto": <boolean>,
    "isHeavilyFiltered": <boolean>,
    "safetyFlag": <boolean>,
    "safetyReason": <string or null>
  },
  "observations": {
    "strengths": [<2 to 4 concise, specific photographic strengths>],
    "weaknesses": [<1 to 4 concise, specific photographic weaknesses>],
    "actionableTips": [<2 to 4 concrete steps to improve the photo, e.g., pose, lighting, framing, background, expression, or retaking>]
  }
}`;

export async function analyzeWithVisionAI(buffer, mimeType) {
  const provider = (process.env.AI_PROVIDER || "gemini").toLowerCase();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (provider === "none" || (!geminiKey && !openaiKey)) {
    return null;
  }

  const base64Image = buffer.toString("base64");
  const safeMime = mimeType && mimeType.startsWith("image/") ? mimeType : "image/jpeg";

  try {
    if (provider === "gemini" && geminiKey) {
      return await callGeminiVision(base64Image, safeMime, geminiKey);
    }
    if (provider === "openai" && openaiKey) {
      return await callOpenAIVision(base64Image, safeMime, openaiKey);
    }
    if (geminiKey) {
      return await callGeminiVision(base64Image, safeMime, geminiKey);
    }
    if (openaiKey) {
      return await callOpenAIVision(base64Image, safeMime, openaiKey);
    }
  } catch (err) {
    console.warn("[aiVision] Vision API failed, falling back to deterministic CV engine:", err.message);
  }
  return null;
}

async function callGeminiVision(base64Image, mimeType, apiKey) {
  const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: VISION_PROMPT },
            { inline_data: { mime_type: mimeType, data: base64Image } },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini HTTP ${response.status}`);
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  const parsed = safeParseJson(rawText);
  return parsed ? { provider: `Gemini (${model})`, ...parsed } : null;
}

async function callOpenAIVision(base64Image, mimeType, apiKey) {
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: VISION_PROMPT },
            {
              type: "image_url",
              image_url: { url: `data:${mimeType};base64,${base64Image}` },
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI HTTP ${response.status}`);
  }

  const data = await response.json();
  const rawText = data?.choices?.[0]?.message?.content || "";
  const parsed = safeParseJson(rawText);
  return parsed ? { provider: `OpenAI (${model})`, ...parsed } : null;
}

function safeParseJson(text) {
  try {
    const cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}
