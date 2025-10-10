// src/api.js (or any frontend file)
export async function generateFromServer(prompt) {
  const res = await fetch('https://smart-assistant-ai.netlify.app/.netlify/functions/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt })
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error('Server error: ' + res.status + ' - ' + txt);
  }
  const json = await res.json();
  return json.result;
}
