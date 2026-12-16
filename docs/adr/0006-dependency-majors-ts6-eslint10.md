# ADR-0006: Major dependency upgrades (TypeScript 6, ESLint 10, @types/node 26)

- Status: accepted (2026-12-16; Davit chose 1A 2A 3A)
- Date: 2026-12-16
- Deciders: Davit, Claude

## Context

Audit DEP-001/002 deferred the majors TypeScript 7, ESLint 10 and @types/node 26.

- ESLint 10 is supported by `eslint-config-next` since 16.4.
- Vercel runs this project on Node 26, so `@types/node` 26 matches the runtime.
- TypeScript 7.0 (native Go port) ships without the JS compiler API; `typescript-eslint`
  (peer range `>=4.8.4 <6.1.0`) cannot use it yet (typescript-eslint issue #10940; Next.js ESLint docs).

## Options considered

1. TypeScript: A) 6.0 now, 7 later when typescript-eslint supports it; B) dual install (TS 6 for
   ESLint, TS 7 alias for tsc/build); C) TS 7 and replace ESLint with oxlint.
2. Other majors: A) one PR with TypeScript; B) separate PRs.
3. Patch/minor updates: A) same PR; B) leave.

## Decision

1A 2A 3A: TypeScript 6.0.3, ESLint 10, @types/node 26, plus patch/minor updates (next 16.5.1,
supabase-js, Playwright, lucide-react, prettier, jsdom, tw-animate-css, eslint-config-prettier), one PR.
No source changes were needed.

## Consequences

- `pnpm check` and `pnpm build` green; ESLint 10 loads the Next, React Hooks and typescript-eslint rules.
- Follow-up: move to TypeScript 7 when typescript-eslint supports it (watch issue #10940).
