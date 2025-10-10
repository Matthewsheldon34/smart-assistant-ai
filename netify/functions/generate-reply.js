const fetch = require("node-fetch");
require("dotenv").config();

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  try {
    const { message, tone } = JSON.parse(event.body || "{}");
    if (!message) {
      return { statusCode: 400, body: JSON.stringify({ error: "message required" }) };
    }

    const prompt = `Message: ${message}
Tone: ${tone || "professional"}
Generate 3 short replies.`;

    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL}:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      }
    );

    const raw = await resp.json();
    const text = raw.candidates?.[0]?.content?.parts?.map((p) => p.text).join("\n") || "";

    return {
      statusCode: 200,
      body: JSON.stringify({ replies: text.split("\n").filter(Boolean) }),
    };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};
