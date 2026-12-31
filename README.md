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
- [Review and submission](EDGE_FUNCTION_SETUP.md) run in Supabase Edge Functions. OpenAI Decisions classifies messages with GPT-6 Luna, and optional rewrites use GPT-6 Luna on Responses (low reasoning effort). Provider failures fall back to Groq and then Together.
- CipherStash protects feedback text before it is stored. The reader authenticates the recipient, respects Postgres row policies and delivery timing, and checks ownership again after decryption. Anonymous message requests omit the writer’s session. The hourly digest checks local notification time, opt-in status and unread items. Mail includes a notification and dashboard link only.

See [AGENTS.md](AGENTS.md) for project conventions and [LICENSE.md](LICENSE.md) for the Functional Source License.

## Daily activity

The `activity` Edge Function accepts a fixed event and route vocabulary. The browser generates a fresh random identifier per SAST day. There are no account identifiers, recipient links, names, free text or raw referrers in the event payload. The service keeps aggregate counts and short-lived, per-bucket deduplication digests. The database removes the previous day's digests after midnight SAST. Global Privacy Control, Do Not Track and known automation suppress reporting. This measurement is best effort. Disabled storage, blockers, bots and separate devices affect counts.

For a read-only report, use the personal Supabase CLI with `db query --linked --project-ref <project-ref> --file scripts/activity-report.sql -o json`. The current SAST day is partial. Use previous complete days for comparisons. Visitor totals estimate distinct browsers per day outside private feedback pages. The feedback form does not collect visitor analytics. Do not sum source, route or daily unique counts as people. Each route pair contains browser and page view counts in that order.

- A link may carry `?via=wa-01` through `wa-08`, `slack-all` or `slack-marketing`. These values identify the link used. A forwarded link retains its label. Attribution lasts up to 30 minutes in that tab and clears on entering a feedback link or unknown route. Direct includes all unattributed activity.
- A sign-up request measures a successful request for a new address. Account creations and confirmations are separate aggregate counts from Auth and can occur on different days. These use current accounts and exclude deleted accounts.
- Dashboard opens and successful link copies measure activation. A copy does not prove a link was sent. A separate daily database counter records new feedback inserts, with no sender details or campaign attribution. A retry of a committed insert counts once. Counters begin at deployment. No user-level funnel is stored.
- For an installation, apply the activity migration, deploy the activity function and then release the browser changes. Verify the aggregate readback and scheduled cleanup separately. The public endpoint only accepts the production origins and project publishable key. The project write budget is 600 events per minute and 50,000 per SAST day.
