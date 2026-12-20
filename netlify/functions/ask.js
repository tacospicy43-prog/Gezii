exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method not allowed' };
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { statusCode: 500, body: JSON.stringify({ error: 'No API key configured' }) };

  let body;
  try { body = JSON.parse(event.body || '{}'); } catch (e) { return { statusCode: 400, body: JSON.stringify({ error: 'Bad request' }) }; }
  const prompt = String(body.prompt || '').slice(0, 4000);
  if (!prompt) return { statusCode: 400, body: JSON.stringify({ error: 'Empty prompt' }) };

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: body.json ? 'application/json' : 'text/plain', maxOutputTokens: 700 }
      })
    });
    if (!r.ok) return { statusCode: 502, body: JSON.stringify({ error: 'AI service error ' + r.status }) };
    const data = await r.json();
    const text = data && data.candidates && data.candidates[0] && data.candidates[0].content &&
      data.candidates[0].content.parts && data.candidates[0].content.parts.map(p => p.text || '').join('');
    if (!text) return { statusCode: 502, body: JSON.stringify({ error: 'Empty AI reply' }) };
    return { statusCode: 200, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) };
  } catch (e) {
    return { statusCode: 502, body: JSON.stringify({ error: 'Could not reach AI service' }) };
  }
};
