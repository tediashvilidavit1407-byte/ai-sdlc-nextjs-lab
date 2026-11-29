# Intent: AI-Native SDLC Next.js Lab

> Status: DRAFT (Phase 1 interview in progress). Sign-off: pending.

## Problem

<!-- What problem are we solving, and for whom? -->

## Proposed outcome

<!-- What does success look like? Measurable where possible. -->

## Core pillars

1. **Full site audit**: architecture, technical, SEO, performance, security, accessibility.
2. **Chatbot and automation bot engines**: agentic/LLM chatbots, automated workflows, deterministic routing.
3. **UX, speed and booking funnel**: Core Web Vitals, high-conversion UX, flawless booking flow.

## Affected users and systems

<!-- Who uses it? Which external systems (booking, CRM, payment, LLM APIs)? -->

## Constraints

<!-- Budget, timeline, hosting, data/privacy, languages (ka/en), etc. -->

## Open questions

<!-- Filled from the interview. -->

## Decisions log

<!-- Date — decision — signed off by -->

## Draft feature: training landing page (2026-11-29, pending sign-off)

Requested by Davit: a 3-language landing page for psychological trainings themed
Military, Military Leadership and Mission Command.

- Routes: `/ka` (default), `/en`, `/ru` via `src/app/[lang]`; `/` redirects by browser language.
- Content: `src/app/[lang]/dictionaries/{ka,en,ru}.ts` (English is the type source).
- Assumptions to confirm: third language is Russian; brand name not yet chosen (descriptive
  title used); contact form is a placeholder until booking/storage is designed in Phase 2.
