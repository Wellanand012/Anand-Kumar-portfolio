# Copilot assistant setup

The portfolio assistant uses the GitHub Copilot SDK through a Vercel serverless API route. Copilot credentials stay on the server and are never shipped to browser code.

## Configure Vercel

1. Open the Vercel project for this portfolio.
2. Add `COPILOT_GITHUB_TOKEN` as an environment variable for Production and Preview deployments.
3. Use a GitHub token that belongs to an account with an available GitHub Copilot subscription.
4. Redeploy the project.

The API route is `api/copilot-chat.js`. It accepts a JSON `POST` with a `question` field and returns `{ "answer": "..." }`.

## Security

- Never add `COPILOT_GITHUB_TOKEN` to `app.js`, `index.html`, or a GitHub repository.
- Keep the Vercel environment variable marked as a secret.
- Rotate the token immediately if it is ever exposed.
