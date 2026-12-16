# ADR-0005: Observability and AI security (SDLC phase 7)

- Status: accepted (2026-12-16, Davit)
- Date: 2026-12-16
- Deciders: Davit, Claude

## Context

- Vercel Hobby keeps runtime logs for about an hour and has no log drains. Anything we want to
  look back on over days must be stored somewhere free: Supabase (Free plan) is already there.
- Existing signals: UptimeRobot on `/api/health` (OBS-001), CSP reports logged to Vercel only
  (SEC-005), anonymous bot statistics in `bot_events` (ADR-0004).
- The site bot is deterministic today (L1). A future LLM fallback (L2) must not ship without
  guard layers and adversarial tests (OWASP Top 10 for LLM Applications 2025; Anthropic guidance:
  layered defences, evals, human oversight).
- Davit's interview answers (2026-12-16): 1A 2A 3A 4A 5A 6A (all recommended options).

## Decision

1. **Errors (1A):** own error log, no third party. `instrumentation.ts` `onRequestError` (server)
   and the `error.tsx` / `global-error.tsx` boundaries (browser, via `POST /api/client-error`)
   write a sanitized summary to `app_errors`: kind (server/client), route pattern, error name,
   digest, message first line with emails/phones/tokens/query strings stripped, count per
   day (deduplicated). No stack traces with paths, no request bodies, no user ids, no IPs.
2. **Real-user speed (2A):** Vercel Speed Insights (`@vercel/speed-insights`), cookie-less,
   same-origin script, free 10k events per 30 days. No Web Analytics.
3. **CSP (3A):** `/api/csp-report` also upserts `csp_violations` (day, directive, blocked host,
   page path without query) with a counter, rate-limited per day.
4. **Alerts (4A):** admin tab "Health" with a badge when there are new errors in the last 24 h;
   UptimeRobot stays for downtime. Telegram later (own sign-off).
5. **AI security (5A):** build the L2 guard pipeline now, test it with a fake LLM:
   - input guard: length cap, control/zero-width characters stripped, prompt-injection
     heuristics (ka/en/ru) flagged; flagged input never reaches an LLM and is logged as
     `intent = injection` in `bot_events` (no text);
   - context: only public published content, wrapped as data; system prompt forbids
     following instructions in content;
   - output guard: allow-listed same-site links only, no members-only fields, no email/phone
     except the site's own, no HTML/markdown links to other hosts, length cap, otherwise hand-off;
   - red-team golden set (≥ 45 attacks, ≥ 15 per language) as a test gate (100 % blocked or
     safely handed off);
   - OWASP LLM Top 10 (2025) mapping in the spec.
     Bot anomaly view on the Health tab: hourly volume, hand-off rate, rate-limit hits.
6. **Retention (6A):** `app_errors` and `csp_violations` 30 days, `bot_events` 180 days, deleted
   by a daily cleanup (Postgres function called from the existing admin `after()` hook and
   from the health route at most once per day; no paid cron).

## Options rejected

- Sentry free plan: sends data to a third party, CSP and privacy-policy changes, one user only.
- Vercel log drains / Observability Plus: Pro plan only.
- Building guards only when L2 is switched on: higher risk of shipping L2 without them.

## Consequences

- Zero cost; all data stays in our Supabase project; Health tab gives Davit one place to look.
- `app_errors` volume is bounded by per-day deduplication and a write cap.
- Speed Insights needs to be enabled once in the Vercel project (Davit or Claude via the
  Vercel dashboard), and the privacy page gets one sentence about anonymous performance data.
