// server.cjs — Gemini backend for deployment (Render)

const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const multer = require("multer");
const path = require("path");

// Node 18+ has fetch built-in; fallback for older Node
let fetchFn;
try {
  fetchFn = fetch;
} catch {
  fetchFn = require("node-fetch");
}

dotenv.config();

// --- Config ---
const app = express();
const PORT = process.env.PORT || 8080;
const GEMINI_KEY = process.env.GEMINI_API_KEY || process.env.LLM_API_KEY;
const GEMINI_MODEL =
  process.env.GEMINI_MODEL || "gemini-2.5-flash-lite-preview-06-17";
const MOCK = String(process.env.MOCK).toLowerCase() === "true";
const FRONTEND_URL = process.env.FRONTEND_URL || "*";

const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

// --- Middleware ---
app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: FRONTEND_URL }));
app.use(express.json());

// File upload middleware using memory storage
const upload = multer({ storage: multer.memoryStorage() });

// Rate limiting: 60 requests per minute per IP
app.use(rateLimit({ windowMs: 60 * 1000, max: 60 }));

// --- Health Check ---
app.get("/health", (req, res) => res.json({ ok: true }));

// --- Root Route ---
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
  if (MOCK) return ["Mock reply one.", "Mock reply two.", "Mock reply three."];

  const resp = await fetchFn(`${GEMINI_URL}?key=${GEMINI_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
  });

  const rawText = await resp.text();

  if (!resp.ok) {
    console.error("❌ Gemini API error:", rawText);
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

  return content
    .split(/\n+/)
    .map((line) => line.replace(/^\s*\d+[.)]\s*/, ""))
    .filter((line) => line.trim() !== "");
}

// --- Routes ---

// Generate short replies
app.post("/generate/reply", async (req, res) => {
  try {
    const { message, tone } = req.body;
    if (!message) return res.status(400).json({ error: "message is required" });

    const replies = await callGemini(buildReplyPrompt(message, tone || "professional"));
    res.json({ replies: replies.slice(0, 3) });
  } catch (err) {
    console.error("❌ Reply error:", err);
    res.status(500).json({ error: "internal_error", details: err.message || "unknown" });
  }
});

// Generate social media posts
app.post("/generate/post", async (req, res) => {
  try {
    const { topic, tone, length } = req.body;
    if (!topic) return res.status(400).json({ error: "topic is required" });

    const posts = await callGemini(buildPostPrompt(topic, tone || "neutral", length || "short"));
    res.json({ posts: posts.slice(0, 3) });
  } catch (err) {
    console.error("❌ Post error:", err);
    res.status(500).json({ error: "internal_error", details: err.message || "unknown" });
  }
});

// Upload and analyze files
app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    // Currently returns basic file info; later can parse or analyze content
    res.json({
      message: "File uploaded successfully",
      filename: req.file.originalname,
      size: req.file.size,
      mimetype: req.file.mimetype,
    });
  } catch (err) {
    console.error("❌ Upload error:", err);
    res.status(500).json({ error: "internal_error", details: err.message || "unknown" });
  }
});

// --- Start Server ---
app.listen(PORT, () => console.log(`🚀 Gemini backend running on port ${PORT}`));
