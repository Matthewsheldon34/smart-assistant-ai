// netlify/functions/generate.js
// Minimal Netlify Function that forwards a prompt to the Gemini API.
// IMPORTANT: Replace GEMINI_ENDPOINT/payload with your provider's exact API shape.

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { prompt } = JSON.parse(event.body || '{}');
    if (!prompt) {
      return {
        statusCode: 400,
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ error: 'prompt required' })
      };
    }

    // ============================
    // Call Gemini (replace payload & endpoint with real Gemini request)
    // ============================
    const geminiResponse = await fetch(process.env.GEMINI_ENDPOINT || 'https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.GEMINI_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        // Example — adapt to Gemini API's exact body
        model: 'gemini-2.5-flash-lite-preview-06-17',
        input: { text: prompt }
      })
    });

    const upstreamText = await geminiResponse.text();
    if (!geminiResponse.ok) {
      console.error('Upstream error', geminiResponse.status, upstreamText);
      return {
        statusCode: 502,
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ error: 'Upstream API error', detail: upstreamText })
      };
    }

    // Parse JSON if the upstream returns JSON
    let upstreamJson;
    try { upstreamJson = JSON.parse(upstreamText); } catch { upstreamJson = upstreamText; }

    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ result: upstreamJson })
    };
  } catch (err) {
    console.error(err);
    return {
      statusCode: 500,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ error: 'Server error' })
    };
  }
};
