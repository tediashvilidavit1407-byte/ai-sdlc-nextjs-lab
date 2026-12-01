# CLAUDE.md

AI-Native SDLC practice lab: Next.js (App Router) + TypeScript + Tailwind CSS v4 + shadcn/ui.
Owner: Davit. Communicate in Georgian.

@AGENTS.md

## Working rules

- Isolation: work only inside this folder. Never read or change other projects.
- Interview-first: do not move to the next SDLC phase without an interview, options, and explicit sign-off.
- Every phase ends by committing its artifact (see "SDLC artifacts").

## Commands (pnpm)

- `pnpm dev` start dev server in the current terminal (http://localhost:3000)
- `pnpm site:start` serves the site in **production mode** (fast) via the on-demand Windows scheduled task `ai-sdlc-dev-server` (no triggers; rebuilds automatically when `src/` or seed content changed). `pnpm site:stop` stops it. Log: `logs/dev-server.log`. Davit does not want it auto-started at sign-in. Use `pnpm dev` (port 3000 must be free) only while actively coding.
- Desktop shortcut "სამხედრო ტრენინგების საიტი" runs `scripts/open-site.ps1` (starts the task if needed, waits, opens /ka). Icon: `scripts/make-icon.ps1` -> `scripts/site.ico`
- Project lives at `D:\Projects\ai-sdlc-nextjs-lab` (outside OneDrive on purpose: sync churn in node_modules disrupts Turbopack)
- `pnpm build` production build
- `pnpm typecheck` / `pnpm lint` / `pnpm format` / `pnpm format:check`
- `pnpm test` unit tests (Vitest), `pnpm test:e2e` browser tests (Playwright)
- `pnpm check` all deterministic gates before reporting work as done

## Structure

- `src/app/` routes, `src/components/ui/` shadcn components, `src/lib/` utilities
- Unit tests next to code as `*.test.tsx`; e2e tests in `e2e/`

## SDLC artifacts

| Phase                         | Artifact                                          | Status       |
| ----------------------------- | ------------------------------------------------- | ------------ |
| 1 Intent & Discovery          | `intent.md`                                       | in interview |
| 2 Architecture                | `docs/adr/`                                       | not started  |
| 3 Harness, context, memory    | `.claude/`, `memory/`                             | not started  |
| 4 Spec & plan                 | `specs/spec.md`, `specs/plan.md`, `specs/todo.md` | not started  |
| 5 Coding loop & orchestration | code + `specs/plan.md`                            | not started  |
| 6 Evaluation & gates          | `REVIEW.md`                                       | not started  |
| 7 AI security & observability | `docs/adr/` + `REVIEW.md`                         | not started  |

## Things Claude gets wrong

(When a mistake happens twice, add the correction here.)

- Windows PowerShell 5.1 `Get-Content`/`Set-Content` without `-Encoding UTF8` corrupts Georgian text. Edit files with Node, the Edit tool, or Git Bash instead.
