// prompts.js
export const replyPrompt = (messageText, tone = "professional") =>
  `You are an assistant that writes concise, context-aware replies.

Incoming message:
"""${messageText}"""

Write 3 separate replies. Keep each under 2 sentences. Tone: ${tone}.
Return them as plain text only, without numbering or labels.`;

export const postPrompt = (topic, tone = "neutral", length = "short") =>
  `You are an assistant that writes social media posts.
Topic: ${topic}
Tone: ${tone}
Length: ${length}

Write 3 separate posts as plain text only. Do not label them as Variation 1, 2, 3.`;
