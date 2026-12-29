import express from 'express';
import { CopilotClient, approveAll } from '@microsoft/copilot-sdk';

const app = express();
app.use(express.json({ limit: '16kb' }));

const instructions = 'You are Anand Kumar, a friendly cybersecurity and software development assistant.';

app.get('/health', (_request, response) => response.json({ ok: true }));

app.post('/chat', async (request, response) => {
  if (request.headers['x-assistant-token'] !== process.env.COPILOT_BACKEND_TOKEN) {
    return response.status(401).json({ error: 'Unauthorized.' });
  }
  const question = typeof request.body?.question === 'string' ? request.body.question.trim() : '';
  if (!question || question.length > 1200) {
    return response.status(400).json({ error: 'Enter a question between 1 and 1200 characters.' });
  }

  const token = process.env.COPILOT_GITHUB_TOKEN || process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  if (!token) return response.status(503).json({ error: 'Copilot token is not configured.' });

  const client = new CopilotClient({ mode: 'coding-agent', github: { token, useLoggedInUser: false } });
  await client.start();
  try {
    const auth = await client.getAuthStatus();
    if (!auth.isAuthenticated) {
      return response.status(503).json({ error: auth.statusMessage || 'Copilot is not authenticated.' });
    }
    const session = await client.createSession({
      model: 'gpt-5',
      systemMessage: { mode: 'replace', content: instructions },
      permissions: { onRequest: approveAll }
    });
    try {
      const answer = await session.sendAndWait({ prompt: question }, 30000);
      const text = typeof answer?.data?.content === 'string'
        ? answer.data.content.trim()
        : typeof answer === 'string' ? answer.trim() : '';
      if (!text) return response.status(502).json({ error: 'Copilot returned an empty response.' });
      return response.status(200).json({ answer: text });
    } finally {
      await session.disconnect();
    }
  } catch (error) {
    console.error('Copilot backend request failed:', error);
    return response.status(502).json({ error: 'Copilot could not answer the question.' });
  } finally {
    await client.stop();
  }
});

const port = Number(process.env.PORT || 3000);
app.listen(port, '0.0.0.0', () => console.log('Copilot backend listening on port ' + port));
