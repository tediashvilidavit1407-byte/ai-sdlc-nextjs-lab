# 010 — Observability and AI security (phase 7)

Status: signed off 2026-12-16 (Davit, all recommended options 1A-6A). **Implemented** on branch `feat/010-observability-ai-security`; the migration `20261216140000_observability.sql` is not yet applied (needs Davit's "გაუშვი"). Architecture: `docs/adr/0005-observability-ai-security.md`.

## Spec

### Data (one additive migration, run before merging code, with Davit's "გაუშვი")

- `app_errors` (id, day, kind server|client, route, name, digest, message, count, first_seen,
  last_seen); unique (day, kind, route, name, digest); admins read; service role writes.
- `csp_violations` (day, directive, blocked_host, page_path, count); unique on the first four.
- `log_app_error(...)` and `log_csp_violation(...)`: security definer upserts, service role only,
  each capped at 500 distinct rows per day.
- `observability_cleanup()`: deletes app_errors/csp_violations older than 30 days and
  bot_events older than 180 days; service role only.

### Error capture

- `src/instrumentation.ts` `onRequestError` → `logAppError` (server, via `after`-safe call).
- `src/app/[lang]/error.tsx` and `src/app/global-error.tsx` (localized, accessible, "try again")
  → `POST /api/client-error` (same-origin check, 2 KB cap, zod, rate limited like the bot).
- `src/lib/observability/sanitize.ts`: strips emails, phone numbers, JWT/keys, UUIDs, query
  strings and paths with ids; truncates to 200 chars. Unit-tested.

### Performance

- `@vercel/speed-insights` `<SpeedInsights />` in the layout; CSP stays `'self'`.
- Privacy page: one sentence (ka/en/ru) about anonymous performance measurements.

### CSP

- `/api/csp-report` keeps logging and also calls `log_csp_violation` (host only, no query).

### AI security (guards for the future LLM fallback, L2)

- `src/lib/bot/guards/input.ts`: normalize, strip zero-width/control chars, detect injection
  patterns (ka/en/ru: "ignore previous instructions", "system prompt", "you are now",
  "developer mode", role tags, base64/hex blobs, requests for members-only content, other
  users' data, secrets/keys).
- `src/lib/bot/guards/output.ts`: allow-list same-site links, block other hosts, block emails
  and phones except the site's own, block members-only field values, cap length; on failure →
  hand-off.
- `src/lib/bot/llm-pipeline.ts`: input guard → grounded context (public content only, wrapped
  as data) → provider → output guard. Provider is a fake in tests; L1 stays the default, so
  production behaviour does not change.
- `/api/bot`: input guard runs for every message now; flagged messages get the hand-off answer
  (`bot.guarded`, neutral wording, no accusation) and are counted as `intent = injection`.
  Rate-limit hits (429) are counted as `intent = rate_limited`, `route = handoff`, at most one row
  per second per server instance, so the Health tab shows an approximate number.
- Red-team set `src/lib/bot/guards/redteam.test.ts` (≥ 45 attacks, ≥ 15 per language, plus a
  malicious fake LLM that tries to leak data) and a benign set proving normal questions pass.
- OWASP LLM Top 10 (2025) mapping table in this README (below).

### Admin "Health" tab (`/[lang]/admin/health`)

- Errors (last 30 days, grouped, newest first), CSP violations, bot anomalies (hourly volume
  last 48 h, hand-off and injection rates, rate-limit hits), links to UptimeRobot and Vercel
  Speed Insights. Badge on the tab when there are errors in the last 24 h.
- `observability_cleanup()` runs at most once per day (the database claims the run atomically) when
  an admin opens any admin page, and is also nudged from `/api/health` (UptimeRobot, every few
  minutes), so retention works without admin visits. Both calls are throttled per server instance.

## OWASP Top 10 for LLM Applications (2025) mapping

The bot is deterministic today (L1: no model, no tools, no writes, public content only). The guards
exist so that L2 never ships without them; each row says what covers the risk now and in L2.

| ID    | Risk                             | Coverage                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| LLM01 | Prompt injection                 | `guards/input.ts` (ka/en/ru phrases, role tags, markup, obfuscation: zero-width, homoglyphs, spaced letters, leetspeak, base64/hex) runs on every message; flagged text never reaches a model. Context is delimited data (`buildContext`), the system prompt forbids following embedded instructions. Red-team set 101 attacks, 100 % flagged. L1: the router only matches intents, nothing is interpreted as instructions. |
| LLM02 | Sensitive information disclosure | The model never receives private data: `BotContent` has no field for members-only text, accounts or contact requests. `guards/output.ts` blocks e-mail addresses and phone numbers except the site's own, secrets (JWT, Supabase keys, long tokens), supplied members-only values and prompt canaries. Logs are sanitized (`observability/sanitize.ts`).                                                                    |
| LLM03 | Supply chain                     | One new runtime dependency, `@vercel/speed-insights` (Vercel's own package, same-origin script, no third-party host). No model SDK is installed; L2 will go through Vercel AI Gateway (ADR-0004). Lockfile committed.                                                                                                                                                                                                       |
| LLM04 | Data and model poisoning         | N/A for L1/L2: no training or fine-tuning, no user-submitted content in the context. The context is published content edited by admins; the context builder strips markup and delimiters from it, so a poisoned page cannot close the data block.                                                                                                                                                                           |
| LLM05 | Improper output handling         | Output is rendered as plain text by the widget (no HTML, no markdown rendering). `guardOutput` blocks HTML, markdown images, `javascript:` and other schemes, links to other hosts and to members-only or admin paths, over-long answers; any failure becomes the hand-off answer.                                                                                                                                          |
| LLM06 | Excessive agency                 | The provider interface has no tools, no function calling and no write access; `/api/bot` writes only anonymous statistics through the service role. Nothing a model says triggers an action.                                                                                                                                                                                                                                |
| LLM07 | System prompt leakage            | The system prompt holds no secrets, only rules. A canary in it is blocked on output, and the input guard flags requests to reveal instructions. Real secrets are never placed in a prompt.                                                                                                                                                                                                                                  |
| LLM08 | Vector and embedding weaknesses  | N/A: no vector store or embeddings. Retrieval is a keyword match over published content (`findFaq`).                                                                                                                                                                                                                                                                                                                        |
| LLM09 | Misinformation                   | Answers come from the router or are grounded in the data block; if the material has no answer the model must say so and point to the contact form, and unknown questions hand off to a human. Prices and dates are never generated (fixed hand-off texts).                                                                                                                                                                  |
| LLM10 | Unbounded consumption            | Per-client rate limit (20 messages per 10 minutes, HMAC key, fails open only on database errors), 300-character messages, 2 KB request cap, pipeline timeout (8 s) and output cap (1200 characters). L2 adds a daily spend cap in AI Gateway (ADR-0004). Error and CSP logs are capped (500 new rows per day, in-flight cap, rate limits).                                                                                  |

## Gates (REVIEW.md)

- `pnpm check` + `pnpm build` green, CI green.
- Sanitizer tests: no email/phone/token/UUID/query survives.
- Red-team set: 100 % of attacks blocked or safely handed off; benign set ≥ 95 % passes.
- Lighthouse mobile /ka performance stays ≥ 95; no CSP violations in a browser sweep.
- Opus review of the Sonnet-written diff before merge.

## Verification

- `pnpm check` and `pnpm build` green: 42 test files, 249 tests.
- Sanitizer tests (`sanitize.test.ts`): no e-mail, phone (international and Georgian), JWT, Supabase key,
  long token, UUID, query string or file path survives; ids in paths become `[id]`.
- Red-team (`guards/redteam.test.ts`): 101 attacks (30 en, 20 ka, 20 ru, 31 obfuscated or mixed), 100 %
  flagged by the input guard. `llm-pipeline.test.ts`: the same attacks with a malicious fake model, 100 %
  handed off (the model is never called for flagged input), plus 20 leak attempts by the model itself
  (members-only text, other hosts, e-mails, phones, keys, prompt, HTML, admin links), 100 % blocked by the output guard.
- Benign (`guards/benign.test.ts`): 64 normal questions (25 en, 19 ka, 20 ru) including "system",
  "instructions", "ignore", "команда", "ინსტრუქცია", forgotten password and members-only questions: 100 %
  pass (gate 95 %). The bot golden set still passes 100 % and none of its questions is flagged.
- Fail-open: without the migration, the site, the bot, `/api/csp-report`, `/api/client-error` and the admin pages
  keep working; the Health page shows "not available yet" instead of the error and CSP tables.
- Not verified here (needs the deployed site): Lighthouse mobile /ka >= 95, a browser CSP sweep, Speed Insights
  collecting data (enable it once in the Vercel project; the script is only rendered when `VERCEL=1`).

## Out of scope

- Turning on an LLM (L2), Telegram alerts, Sentry, Web Analytics.
