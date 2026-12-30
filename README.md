# blindspot

> “Faithful are the wounds of a friend.” — Proverbs 27:6

[Blindspot](https://www.blindspot.ltd) lets people ask for honest anonymous feedback. A recipient shares a personal link. The writer reviews their message and can choose immediate delivery, about a week, or about a month. Recipients can search, favourite and archive messages and manage digest preferences.

## Development

The app uses React 19, Vite 8, TypeScript, Tailwind, Supabase and Vercel. Use Node 24 and Deno 2.

```sh
npm ci
npx playwright install --only-shell chromium
npm run check
```

No live account is needed. The check runs ESLint, TypeScript, Deno checks and tests, and offline Playwright scenarios for desktop and mobile Chromium. Browser tests serve the production bundle with mocked services. The build checks the initial script budget and rejects server-only AI configuration. Use `npm run test:edge` or `npm run test:e2e` for a focused run.

For a real frontend build, set the two public variables in [.env.example](.env.example) and run `npm run build`. Vercel builds from source. The test command rebuilds `dist` with fixtures, so never publish its output.

## How it works

- Anonymous landing visits skip account initialisation. Signed-in sessions, auth callbacks and protected pages load Supabase as needed.
- [Review and submission](EDGE_FUNCTION_SETUP.md) run in Supabase Edge Functions. OpenAI Decisions classifies messages. Optional rewrites use Responses. Provider failures fall back to Groq and then Together.
- Postgres enforces recipient visibility and delivery timing. The hourly digest checks local notification time, opt-in status and unread items. The browser never sends mail.

See [AGENTS.md](AGENTS.md) for project conventions and [LICENSE.md](LICENSE.md) for the Functional Source License.
