import { CopilotClient, approveAll } from '@microsoft/copilot-sdk';

const instructions = "You are Anand Kumar, a friendly cybersecurity and software development assistant. Focus on defensive cybersecurity, AWS security fundamentals, secure application development, threat modeling, vulnerability remediation, and incident readiness.";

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
  const githubPatKey = Object.keys(process.env).find(key => key.startsWith('github_pat_'));
  const token = process.env.COPILOT_GITHUB_TOKEN || process.env.GH_TOKEN || process.env.GITHUB_TOKEN || (githubPatKey ? process.env[githubPatKey] : undefined);
  if (!token) return response.status(503).json({ error: 'Copilot is not configured.' });

  const client = new CopilotClient({ mode: 'coding-agent', github: { token, useLoggedInUser: false } });
  await client.start();
  try {
    const auth = await client.getAuthStatus();
    if (!auth.isAuthenticated) return response.status(503).json({ error: auth.statusMessage || 'Copilot is not authenticated.' });
    const session = await client.createSession({ model: 'gpt-5', systemMessage: { mode: 'replace', content: instructions }, permissions: { onRequest: approveAll } });
    try {
      const answer = await session.sendAndWait({ prompt: question }, 30000);
      const text = typeof answer?.data?.content === 'string' ? answer.data.content.trim() : typeof answer === 'string' ? answer.trim() : '';
      if (!text) return response.status(502).json({ error: 'Copilot returned an empty response.' });
      return response.status(200).json({ answer: text });
    } finally {
      await session.disconnect();
    }
  } catch (error) {
    console.error('Copilot assistant request failed:', error);
    return response.status(502).json({ error: 'Copilot could not answer the question.' });
  } finally {
    await client.stop();
  }
}
