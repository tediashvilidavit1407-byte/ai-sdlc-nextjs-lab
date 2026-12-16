# REVIEW.md

> Phase 6 artifact. Draft placeholder.

## Deterministic gates (must pass)

- `pnpm typecheck` · `pnpm lint` · `pnpm format:check` · `pnpm test` · `pnpm build`
- Site bot (spec 009): golden set `src/lib/bot/golden.test.ts` (>= 66 questions, >= 22 per language) must reach >= 95 %,
  and every miss must degrade to hand-off, never to a wrong answer (runs inside `pnpm test`).
- Contact triage (spec 009 part B): golden set `src/lib/contact/classify.golden.test.ts` (>= 36 messages, >= 12 per language)
  must reach >= 90 % category accuracy and 100 % language and priority (runs inside `pnpm test`).

## Review passes

1. Bugs and correctness
2. Security (secrets, injection, least privilege)
3. Accessibility, performance, SEO

## Severity

blocker · major · minor · nit (max 5 nits per review)
