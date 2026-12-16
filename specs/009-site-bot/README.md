# 009 — Site bot: visitor assistant + contact automation

Status: signed off 2026-12-16 (LLM off, option L1). **PR A implemented** on branch `feat/009-site-bot`; the migration `20261216090000_site_bot.sql` is not yet applied (needs Davit's "გაუშვი"). **PR B implemented** on branch `feat/009-contact-triage` (migration `20261216120000_contact_triage.sql` not yet applied). Architecture: `docs/adr/0004-site-bot-engine.md`.

## Spec

### Part A — visitor assistant (PR A)

- A chat button bottom-right on every public page (ka/en/ru). Opens an accessible dialog
  (focus trap, Esc closes, `aria-live` answers, keyboard and screen-reader friendly).
- Starts with quick-reply buttons: Programs, Trainer, How it works (principles), FAQ,
  Contact, Registration. Visitors can also type (max 300 characters).
- Intents and answers:
  | Intent          | Answer built from                                        |
  | --------------- | -------------------------------------------------------- |
  | greeting / help | dictionary text + quick replies                          |
  | programs        | published programs (title + short_info + link)           |
  | program detail  | program matched by title/slug words → short_info + link  |
  | trainer         | published trainer card + link                            |
  | principles      | principles list + link                                   |
  | faq             | best-matching published FAQ (table empty now → hand-off) |
  | contact         | contact section link                                     |
  | registration    | "registration is currently closed" (from the flag)       |
  | privacy         | privacy page link                                        |
  | unknown         | hand-off: "Ask us directly" → contact form, prefilled    |
- Hand-off passes the question through `sessionStorage` (never the URL) and the form shows it
  for the visitor to edit before sending.
- Members-only content (program modules, details) is never quoted, only linked.
- Endpoint `POST /api/bot` (Node runtime): zod-validated `{ locale, message | intent }`,
  returns `{ text, links[], quickReplies[], route }`. Rate limit 20 / 10 min per hashed IP → 429.
- No third-party scripts; the widget is lazy-loaded so it does not affect LCP.

### Part B — contact automation (PR B)

- On each new contact request a deterministic classifier stores:
  `category` (program_inquiry, registration, partnership, media, other),
  `priority` (high if a program or organisation is named, otherwise normal),
  `detected_lang` (by script: Georgian / Cyrillic / Latin).
- Admin inbox `/[lang]/admin/contacts`: category and priority chips, filter, and a "reply draft"
  box (template per category × language, copy button). Davit sends replies himself.
- Admin nav shows a badge with the count of unhandled requests.

### Data (one additive migration per PR, run before merging code, each with Davit's "გაუშვი")

- PR A: `bot_events` (id, created_at, locale, intent, route, latency_ms) — insert via service
  role only; admins read. `bot_rate` (key_hash, window_start, hits) + function `bot_rate_hit()`
  (security definer, service role only) + cleanup of rows older than 1 day.
- PR B: `contact_requests` + `category`, `priority`, `detected_lang` (nullable, checked values).

## Plan

1. PR A: migration → `src/lib/bot/` (normalize, intents, router, content, rate-limit, llm stub)
   → `/api/bot` → widget → dictionaries ka/en/ru → admin "Bot stats" card → tests → e2e.
2. PR B: migration → `src/lib/contact/classify.ts` + templates → contact action stores triage
   → admin inbox chips/filter/draft → nav badge → tests.

## Gates (REVIEW.md)

- `pnpm check` green, CI green.
- Golden set `src/lib/bot/golden.test.ts`: ≥ 60 questions (≥ 20 per language) → expected intent;
  must reach ≥ 95 % accuracy; every miss must route to hand-off, never to a wrong answer.
- Classifier golden set ≥ 30 messages, ≥ 90 % category accuracy.
- Lighthouse mobile /ka performance stays ≥ 95, a11y 100; no CSP violations.
- Opus review of the diff before merge (Sonnet writes, Opus reviews).

## Out of scope now

- LLM fallback (L2), Telegram and email notifications: later, each with its own sign-off.

## Verification (PR A)

- `pnpm check` and `pnpm build` green.
- Golden set `src/lib/bot/golden.test.ts`: 3 languages plus mixed-language input, 100 % accuracy; a miss may only
  degrade to hand-off (`unknown`).
- Unit tests: normalize, router, answer (members-only content never quoted, hand-off for an empty FAQ, registration
  closed), rate limit (key rotates daily, fails open when the migration is missing), `/api/bot` (400, 403, 413, 429,
  200 shape, message text never logged), widget panel, stats summary.
- e2e `e2e/bot.spec.ts`: open the widget, press "Programs", see program links, Esc returns focus to the launcher.
- Before the bot is counted on in production: apply the migration, then check `/en/admin/bot`; until then the endpoint
  works (rate limiting fails open, statistics are skipped with a warning).
- Not done in this PR: Lighthouse mobile run on the deployed site (gate above), to be measured after deploy.

## Verification (PR B)

- Status: PR B implemented (contact triage). Deterministic, no LLM; the admin panel is the only notification.
- `pnpm check` and `pnpm build` green.
- Classifier golden set `src/lib/contact/classify.golden.test.ts`: 43 messages (ka, en, ru and mixed-script, with and
  without organisation/program), 100 % category, language and priority (gate: >= 90 % category). Precedence:
  media > partnership > registration > program_inquiry > other; a chosen program alone means program_inquiry.
- Unit tests: reply templates (5 categories x 3 languages, name present, no "undefined", no figures), `submitContact`
  (triage fields stored, retry without them on an unknown-column error, no retry on other errors, honeypot unchanged),
  contact queries (stored vs computed triage, old-select fallback, category filter, open count).
- Backward compatible: until `20261216120000_contact_triage.sql` is applied, the form still stores requests (retry
  without triage), the inbox falls back to the old columns and computes chips on the fly. Apply it with Davit's
  "გაუშვი" before relying on stored triage.
- Not done here: Telegram/email notifications (later, own sign-off). Replies are never sent automatically.
