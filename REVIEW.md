# REVIEW.md

> Phase 6 artifact. Draft placeholder.

## Deterministic gates (must pass)

- `pnpm typecheck` · `pnpm lint` · `pnpm format:check` · `pnpm test` · `pnpm build`
- Site bot (spec 009): golden set `src/lib/bot/golden.test.ts` (>= 66 questions, >= 22 per language) must reach >= 95 %,
  and every miss must degrade to hand-off, never to a wrong answer (runs inside `pnpm test`).
- Observability and AI security (spec 010): sanitizer tests (no e-mail, phone, token, UUID or query string survives),
  red-team set `src/lib/bot/guards/redteam.test.ts` (>= 45 attacks, >= 15 per language; 100 % flagged, and 100 % safely
  handed off with a malicious fake model in `llm-pipeline.test.ts`), benign set `guards/benign.test.ts` (>= 45 questions,
  > = 95 % pass). Before merging: Lighthouse mobile /ka performance >= 95 and no CSP violations in a browser sweep.
- Contact triage (spec 009 part B): golden set `src/lib/contact/classify.golden.test.ts` (>= 36 messages, >= 12 per language)
  must reach >= 90 % category accuracy and 100 % language and priority (runs inside `pnpm test`).

## Review passes

1. Bugs and correctness
2. Security (secrets, injection, least privilege)
3. Accessibility, performance, SEO

## Severity

blocker · major · minor · nit (max 5 nits per review)
