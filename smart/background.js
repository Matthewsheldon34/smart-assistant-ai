/* global chrome */

// ⚠️ Never set USE_DIRECT_GEMINI=true in public release
const USE_DIRECT_GEMINI = false;

// Backend URL (update to your deployed backend)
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

      if (USE_DIRECT_GEMINI) {
        console.warn("Direct Gemini call enabled — unsafe for public release!");
        const prompt = `The user wrote: "${message}". Generate 3 smart replies in a ${tone} tone. Keep them short, natural, and ready to send.`;
        
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${GEMINI_API_KEY}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
            signal: controller.signal,
          }
        );

        if (!res.ok) {
          const text = await res.text();
          throw new Error(`Gemini error ${res.status}: ${text}`);
        }

        const json = await res.json();
        data = json.candidates?.[0]?.content?.parts?.map(p => p.text) || ["No reply generated."];

      } else {
        // Backend call (safe for production)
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
      }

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
