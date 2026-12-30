# Edge functions and release order

Vercel publishes the web client. Supabase runs three separate Deno functions. Check the linked project before deploying. Use a project with modern publishable and secret keys named `default`. The historical variable name `VITE_SUPABASE_ANON_KEY` holds the publishable key. Keep legacy keys disabled.

## Configuration

Set the following in the Edge Function secret store. Pass values via a secure input stream. Keep real values out of migrations, frontend variables, logs and command arguments.

| Name | Purpose |
| --- | --- |
| `BLINDSPOT_OPENAI_KEY` | Personal OpenAI account with Decisions and Responses access |
| `GROQ_API_KEY` | Optional first fallback using GPT-OSS 20B |
| `TOGETHER_API_KEY` | Optional existing Llama 3.3 70B Turbo fallback, subject to account availability |
| `FEEDBACK_SIGNING_KEY` | Independent random 32-byte secret shared by review and submission |
| `DIGEST_CRON_SECRET` | Match the secret named `blindspot_digest_cron` in Supabase Vault |
| `RESEND_API_KEY` | Mail delivery from the verified sender |

## Behaviour

The public functions validate the project publishable key. The client has no direct insert permission. The scheduler uses a separate secret. These checks are required because publishable keys are not user JWTs. Keep the function configuration in [supabase/config.toml](supabase/config.toml) aligned with the handlers.

Review accepts 10 to 4,000 characters for a valid recipient. The budget is shared across the project, with 30 reviews per minute and 1,000 per UTC day. The database keeps aggregate counters only. Only the draft text goes to the model provider.

[Decisions](https://developers.openai.com/api/docs/guides/decisions) selects one of five categories. The app approves constructive feedback, allows elaboration, offers edits for harsh but recoverable feedback, and blocks insults and irrelevant text. Only elaborate and reject can request a rewrite. Refusals stop review. Timeouts, invalid answers and provider errors advance to the next configured provider. If all fail, the draft remains editable and submission stays unavailable.

Approvals expire after one hour and cover the exact text, recipient, rewrite flag and insert ID. Retrying a submission with the same approval is idempotent. The server applies the delivery delay and up to two days of jitter to scheduled items.

## Release and recovery

1. Run `npm run check` and `npm audit`. Inspect pending migrations with `db push --dry-run`. On an upgrade from the legacy client, release the delivery prerequisites first, synchronise the scheduler secret, and defer the insert restriction until the new client is serving.
2. Deploy `review-feedback`, `submit-feedback` and `send-feedback-digest` with the Supabase CLI, explicit project ref and `--use-api`. Verify the import map for the digest. The scheduler should invoke the database function without embedding any credentials in the command.
3. Stage the Vercel build using the publishable key. Check the deep links, promote, then enforce the insert restriction. Verify an approved and a rejected example. Use only a disposable account with notifications turned off for a live share. Remove it and verify cleanup.
4. Confirm the hourly schedule, queue eligibility and response status. A zero-item run verifies the integration without sending email. Never trigger real recipient mail as a test.

If a release fails, redeploy the last compatible client and function versions together. Pre-migration clients use disabled keys and direct inserts. Preserve the new key and review requirements during recovery. Rotating the signing key invalidates outstanding approvals.
