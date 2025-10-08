// server.cjs — Gemini-only backend (CommonJS)
const fetch = require("node-fetch").default;
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

dotenv.config();

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 8080;
const GEMINI_KEY = process.env.LLM_API_KEY; // your Gemini API key
const GEMINI_MODEL =
  process.env.GEMINI_MODEL || "gemini-2.5-flash-lite-preview-06-17";
const MOCK = process.env.MOCK === "true";

// Gemini API endpoint
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

// Rate limiting
const limiter = rateLimit({ windowMs: 60 * 1000, max: 60 });
app.use(limiter);

// Health check
app.get("/health", (req, res) => res.json({ ok: true }));

// --- Prompt helpers ---
function replyPrompt(message, tone) {
  return `Message: ${message}
Tone: ${tone}
Generate 3 short replies. Return them as plain text only, without numbering or labels. Each reply should be under 2 sentences.`;
}

function postPrompt(topic, tone, length) {
  return `Topic: ${topic}
Tone: ${tone}
Length: ${length}
Generate 3 social media posts as plain text only. Do not label them or number them.`;
}

// --- Generate Reply ---
app.post("/generate/reply", async (req, res) => {
  try {
    const { message, tone } = req.body;
    if (!message) return res.status(400).json({ error: "message is required" });

    const prompt = replyPrompt(message, tone || "professional");

    if (MOCK) {
      return res.json({
        replies: [
          "Thanks — I can do that. What time?",
          "Appreciate the message. I'm available tomorrow afternoon.",
          "Sounds good! Let me know the details."
        ],
      });
    }

    const response = await fetch(`${GEMINI_URL}?key=${GEMINI_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      console.error("Gemini API error:", text);
      return res.status(502).json({ error: "Gemini API error", details: text });
    }

    const j = await response.json();
    const content =
      j.candidates?.[0]?.content?.parts?.map((p) => p.text).join("\n") || "";

    const replies = content
      .split(/\n+/)
      .map(r => r.replace(/^\s*\d+[.)]\s*/, "")) // remove accidental numbering
      .filter(line => line.trim() !== "")
      .slice(0, 4);

    res.json({ replies, raw: content });
  } catch (err) {
    console.error("Server error:", err);
    res.status(500).json({ error: "internal_error", details: err.message });
  }
});

// --- Generate Post ---
app.post("/generate/post", async (req, res) => {
  try {
    const { topic, tone, length } = req.body;
    if (!topic) return res.status(400).json({ error: "topic is required" });

    const prompt = postPrompt(topic, tone || "neutral", length || "short");

    const response = await fetch(`${GEMINI_URL}?key=${GEMINI_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      console.error("Gemini API error:", text);
      return res.status(502).json({ error: "Gemini API error", details: text });
    }

    const j = await response.json();
    const content =
      j.candidates?.[0]?.content?.parts?.map((p) => p.text).join("\n") || "";

    const posts = content
      .split(/\n+/)
      .map(r => r.replace(/^\s*\d+[.)]\s*/, "")) // remove accidental numbering
      .filter(line => line.trim() !== "")
      .slice(0, 3);

    res.json({ posts, raw: content });
  } catch (err) {
    console.error("Server error:", err);
    res.status(500).json({ error: "internal_error", details: err.message });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Gemini backend running on http://localhost:${PORT}`);
});
