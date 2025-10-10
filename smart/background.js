/* global chrome */

// ⚠️ Never set USE_DIRECT_GEMINI=true in public release
const USE_DIRECT_GEMINI = false;

// Backend URL (deployed on Render)
const BACKEND_URL = "https://smart-assistant-backend.onrender.com";

console.log("Background service worker running");

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type !== "fetchReplies") return;

  const { message, tone } = request;
  if (!message) return sendResponse({ error: "No message provided" });

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout

  async function fetchReplies() {
    try {
      let data = [];

      // Always use backend in production
      const res = await fetch(`${BACKEND_URL}/generate/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, tone }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Backend error ${res.status}: ${text}`);
      }

      const json = await res.json();
      if (!json.replies || !Array.isArray(json.replies)) {
        throw new Error("Invalid backend response format");
      }

      data = json.replies;
      clearTimeout(timeoutId);
      sendResponse({ replies: data });

    } catch (err) {
      clearTimeout(timeoutId);
      console.error("Fetch error:", err);
      const msg = err.name === "AbortError" ? "Request timed out" : err.message || "Unknown error";
      sendResponse({ error: msg });
    }
  }

  fetchReplies();
  return true; // keep async channel open
});
