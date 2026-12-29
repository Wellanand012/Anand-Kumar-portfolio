export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return response.status(405).json({ error: 'Method not allowed.' });
  }

  const question = typeof request.body?.question === 'string' ? request.body.question.trim() : '';
  if (!question || question.length > 1200) {
    return response.status(400).json({ error: 'Enter a question between 1 and 1200 characters.' });
  }

  const backendUrl = process.env.COPILOT_BACKEND_URL;
  const backendToken = process.env.COPILOT_BACKEND_TOKEN;
  if (!backendUrl || !backendToken) {
    return response.status(503).json({ error: 'Hosted Copilot backend is not configured.' });
  }

  try {
    const endpoint = backendUrl.endsWith('/') ? backendUrl.slice(0, -1) + '/chat' : backendUrl + '/chat';
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-assistant-token': backendToken
      },
      body: JSON.stringify({ question })
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return response.status(upstream.status).json({ error: data.error || 'Copilot backend could not answer.' });
    }
    return response.status(200).json(data);
  } catch (error) {
    console.error('Copilot backend proxy failed:', error);
    return response.status(502).json({ error: 'Could not reach the hosted Copilot backend.' });
  }
}
