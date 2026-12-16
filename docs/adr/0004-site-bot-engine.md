# ADR-0004: Site bot engine (deterministic routing first, optional LLM fallback)

- Status: accepted (2026-12-16; Davit chose L1: LLM off)
- Date: 2026-12-16
- Deciders: Davit, Claude

## Context

Pillar 2 of `intent.md` is "chatbot and automation bot engines". Davit's interview answers (2026-12-16):

1. Visitor assistant first (ka/en/ru), then admin automation (sort incoming contact requests, draft a reply).
2. A deterministic router answers first; an LLM is only a fallback. Stay free.
3. Public for every visitor, with a rate limit.
4. No chat text is stored, only anonymous statistics.
5. When the bot cannot answer, it offers the contact form prefilled with the question.
6. Admin is notified in the admin panel now; Telegram and then email later.

Findings (2026-12-16):

- Vercel AI Gateway's monthly free credit requires a payment method on the team, and its free-tier
  subset has no Anthropic models; the free models offer no "no training on prompt data" guarantee.
- Claude Haiku 5.5 costs $0.10 / $0.50 per 1M input/output tokens. A fallback answer is about
  2k input + 200 output tokens, so 1,000 fallback answers cost about $0.30.
- Anthropic's "Building effective agents" recommends the simplest workflow that works; routing
  (classify, then hand to a specialised handler) fits a site with distinct question categories.
- The site enforces a strict CSP (SEC-005), so no third-party chat widget or script.

## Options considered

**Engine**

- A. Deterministic intent router over Supabase content, LLM fallback behind a provider interface.
- B. LLM for every message (agent with tools). Better on free text, costs per message, harder to test.
- C. Third-party chat widget. Breaks the CSP, sends visitor text to another company.

**LLM fallback provider**

- L1. Off now (`BOT_LLM=off`). The fallback is the contact-form hand-off. Zero cost, zero data sent out.
- L2. Claude Haiku 5.5 through Vercel AI Gateway (OIDC, no key in code), with a $1/month Gateway
  budget and a server-side daily cap on LLM calls. Needs a card on Vercel; cost is cents per month.
- L3. A free Gateway model. No Claude, weak Georgian, prompts may be used for training.

## Decision

- Engine **A**. Intents are data (`src/lib/bot/intents.ts`): per-locale keyword/phrase patterns
  plus quick-reply buttons; handlers build answers only from published Supabase content
  (programs, trainer, principles, FAQs, contact info, registration status, privacy page).
- Provider **L1 now**, with the `LlmProvider` interface ready so **L2** is a config change plus an
  ADR update when Davit decides to add a card. The LLM, when on, only rephrases retrieved
  content (grounded, no tools, no database writes, 300-token cap, 8 s timeout).
- Rate limit in Postgres (free, works across serverless instances): a salted SHA-256 of the IP,
  20 messages per 10 minutes; rows older than 1 day are deleted.
- Statistics table `bot_events` (locale, intent, route rule/llm/handoff, latency). No text, no IP.
- Admin automation (part B) is deterministic too: a classifier sets category, priority and
  detected language on each new contact request, and the admin inbox shows a reply draft from
  templates plus a "new" badge in the admin nav.

## Consequences

- Works today at zero cost and is fully unit-testable (golden question set as a gate).
- Free-form questions outside the patterns go to the contact form until L2 is switched on.
- Adding Telegram/email notifications later only adds a notifier next to the admin badge.
- Phase 7 (step 3) builds on `bot_events` for observability and adds prompt-injection tests for L2.
