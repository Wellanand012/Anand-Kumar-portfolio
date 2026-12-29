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
          { role: 'system', content: 'You are Anand Kumar, a friendly cybersecurity and software development assistant.' },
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

    let answer = '';
    const choice = data && data.choices && data.choices[0];
    const choicesContent = choice && choice.message ? choice.message.content : null;
    if (typeof choicesContent === 'string') answer = choicesContent.trim();
    else if (Array.isArray(choicesContent)) {
      const parts = [];
      for (const part of choicesContent) {
        if (typeof part === 'string') parts.push(part);
        else if (part && typeof part.text === 'string') parts.push(part.text);
      }
      answer = parts.join(' ').trim();
    }
    if (!answer && typeof data.output_text === 'string') answer = data.output_text.trim();
    if (!answer && typeof data.text === 'string') answer = data.text.trim();
    if (!answer && typeof data.result === 'string') answer = data.result.trim();

    if (!answer) {
      console.error('GitHub Models returned unexpected payload:', data);
      return response.status(502).json({ error: 'Copilot Models returned an empty response.' });
    }
    return response.status(200).json({ answer: answer });
  } catch (error) {
    console.error('GitHub Models fallback failed:', error);
    return response.status(502).json({ error: 'Could not reach Copilot Models.' });
  }
}
