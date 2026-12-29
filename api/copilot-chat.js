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
  if (backendUrl && backendToken) {
    try {
      const endpoint = backendUrl.endsWith('/') ? backendUrl.slice(0, -1) + '/chat' : backendUrl + '/chat';
      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-assistant-token': backendToken },
        body: JSON.stringify({ question })
      });
      const data = await upstream.json().catch(() => ({}));
      if (upstream.ok) return response.status(200).json(data);
    } catch (error) {
      console.error('Hosted Copilot backend failed:', error);
    }
  }

  const githubToken = process.env.COPILOT_GITHUB_TOKEN;
  if (!githubToken) {
    return response.status(503).json({ error: 'Copilot assistant is not configured.' });
  }

  try {
    const upstream = await fetch('https://models.github.ai/inference/chat/completions', {
      method: 'POST',
      headers: {
        'Accept': 'application/vnd.github+json',
        'Authorization': 'Bearer ' + githubToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'openai/gpt-4o-mini',
        messages: [
          { role: 'system', content: 'You are Anand Kumar, a friendly cybersecurity and software development assistant. Focus on defensive cybersecurity, AWS security fundamentals, secure application development, threat modeling, vulnerability remediation, and incident readiness.' },
          { role: 'user', content: question }
        ],
        max_tokens: 500,
        temperature: 0.3
      })
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      console.error('GitHub Models request failed:', data);
      return response.status(upstream.status).json({ error: 'Copilot Models could not answer the question.' });
    }

    let answer = data?.choices?.[0]?.message?.content;
    if (Array.isArray(answer)) {
      answer = answer.filter(part => typeof part === 'string' || typeof part?.text === 'string')
        .map(part => typeof part === 'string' ? part : part.text)
        .join('
')
        .trim();
    }
    if (!answer && Array.isArray(data?.output)) {
      answer = data.output
        .flatMap(item => Array.isArray(item?.content) ? item.content : [])
        .filter(part => typeof part?.text === 'string')
        .map(part => part.text)
        .join('
')
        .trim();
    }
    if (typeof answer !== 'string' || !answer.trim()) {
      return response.status(502).json({ error: 'Copilot Models returned an empty response.' });
    }
    return response.status(200).json({ answer: answer.trim() });
  } catch (error) {
    console.error('GitHub Models fallback failed:', error);
    return response.status(502).json({ error: 'Could not reach Copilot Models.' });
  }
}
