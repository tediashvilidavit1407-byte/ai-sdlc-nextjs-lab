# 010 — Observability and AI security (phase 7)

Status: draft, waiting for Davit's sign-off. Architecture: `docs/adr/0005-observability-ai-security.md`.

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
  and are counted as `intent = injection`.
- Red-team set `src/lib/bot/guards/redteam.test.ts` (≥ 45 attacks, ≥ 15 per language, plus a
  malicious fake LLM that tries to leak data) and a benign set proving normal questions pass.
- OWASP LLM Top 10 (2025) mapping table in this README after implementation.

### Admin "Health" tab (`/[lang]/admin/health`)

- Errors (last 30 days, grouped, newest first), CSP violations, bot anomalies (hourly volume
  last 48 h, hand-off and injection rates, rate-limit hits), links to UptimeRobot and Vercel
  Speed Insights. Badge on the tab when there are errors in the last 24 h.
- `observability_cleanup()` runs at most once per day when an admin opens any admin page.

## Gates (REVIEW.md)

- `pnpm check` + `pnpm build` green, CI green.
- Sanitizer tests: no email/phone/token/UUID/query survives.
- Red-team set: 100 % of attacks blocked or safely handed off; benign set ≥ 95 % passes.
- Lighthouse mobile /ka performance stays ≥ 95; no CSP violations in a browser sweep.
- Opus review of the Sonnet-written diff before merge.

## Out of scope

- Turning on an LLM (L2), Telegram alerts, Sentry, Web Analytics.
