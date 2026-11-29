# ADR-0001: Base project stack

- Status: proposed (to be confirmed in Phase 2)
- Date: 2026-11-29
- Deciders: Davit, Claude

## Context

Bootstrap a modern practice workspace for an AI-native SDLC.

## Decision

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript 5 · Tailwind CSS 4 · shadcn/ui ·
pnpm · ESLint 9 + eslint-config-prettier · Prettier 3 (+ tailwind plugin) · Vitest 5 + Testing Library ·
Playwright.

## Consequences

Deterministic gates are available from day one (`pnpm check`). Database, auth, hosting and LLM
providers are deliberately left open for Phase 2.
