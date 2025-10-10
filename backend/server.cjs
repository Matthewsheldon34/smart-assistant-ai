// server.cjs — Gemini backend for deployment (Render)

const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

// Node 18+ has fetch built-in; fallback for older Node
let fetchFn;
try {
  fetchFn = fetch;
} catch {
  fetchFn = require("node-fetch");
}

dotenv.config(); // Load .env locally

// --- Config ---
const app = express();
const PORT = process.env.PORT || 8080;
const GEMINI_KEY = process.env.GEMINI_API_KEY || process.env.LLM_API_KEY;
const GEMINI_MODEL =
  process.env.GEMINI_MODEL || "gemini-2.5-flash-lite-preview-06-17";
const MOCK = String(process.env.MOCK).toLowerCase() === "true";

const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

// --- Middleware ---
app.set("trust proxy", 1); // ✅ Fix for Render/Heroku proxy headers
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || "*",
}));
app.use(express.json());

// Rate limiting: 60 requests/min per IP
app.use(rateLimit({ windowMs: 60 * 1000, max: 60 }));

// --- Health check ---
app.get("/health", (req, res) => res.json({ ok: true }));

// --- Root route (for testing Render deploy) ---
app.get("/", (req, res) => {
  res.send("🚀 Gemini backend is running!");
});

// --- Helpers ---
function buildReplyPrompt(message, tone) {
  return `Message: ${message}
Tone: ${tone}
Generate 3 short replies. Plain text only. No numbering or labels. Each under 2 sentences.`;
}

function buildPostPrompt(topic, tone, length) {
  return `Topic: ${topic}
Tone: ${tone}
Length: ${length}
Generate 3 social media posts. Plain text only. Do not number or label them.`;
}

async function callGemini(prompt) {
  if (MOCK) {
    return [
      "Mock reply one.",
      "Mock reply two.",
      "Mock reply three."
    ];
  }

  const resp = await fetchFn(`${GEMINI_URL}?key=${GEMINI_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
  });

  const rawText = await resp.text();

  if (!resp.ok) {
    console.error("Gemini API error:", rawText);
    throw new Error(`Gemini API error: ${rawText}`);
  }

  let json;
  try {
    json = JSON.parse(rawText);
  } catch {
    throw new Error("Invalid JSON from Gemini: " + rawText);
  }

  const content =
    json.candidates?.[0]?.content?.parts?.map((p) => p.text).join("\n") || "";

  const lines = content
    .split(/\n+/)
    .map((line) => line.replace(/^\s*\d+[.)]\s*/, "")) // strip numbering
    .filter((line) => line.trim() !== "");

  return lines;
}

// --- Routes ---
app.post("/generate/reply", async (req, res) => {
  try {
    const { message, tone } = req.body;
    if (!message) return res.status(400).json({ error: "message is required" });

    const prompt = buildReplyPrompt(message, tone || "professional");
    const replies = await callGemini(prompt);

    res.json({ replies: replies.slice(0, 3) });
  } catch (err) {
    console.error("Reply error:", err);
    res.status(500).json({ error: "internal_error", details: err.message });
  }
});

app.post("/generate/post", async (req, res) => {
  try {
    const { topic, tone, length } = req.body;
    if (!topic) return res.status(400).json({ error: "topic is required" });

    const prompt = buildPostPrompt(topic, tone || "neutral", length || "short");
    const posts = await callGemini(prompt);

    res.json({ posts: posts.slice(0, 3) });
  } catch (err) {
    console.error("Post error:", err);
    res.status(500).json({ error: "internal_error", details: err.message });
  }
});

// --- Start server ---
app.listen(PORT, () => {
  console.log(`🚀 Gemini backend running on port ${PORT}`);
});
