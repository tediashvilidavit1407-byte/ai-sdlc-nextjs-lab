# Military Psychology Training · trilingual training platform

**Live:** [ncoapa.vercel.app](https://ncoapa.vercel.app) · Georgian / English / Russian

A full-stack Next.js platform for professional psychological training programmes for military
personnel and leaders: operational resilience, military leadership and Mission Command. It
pairs a public, SEO-ready marketing site with a members-only area, role-based registration and
an admin panel, all driven by content stored in Supabase.

Built as a practice lab for an **AI-native software development lifecycle**: every feature went
through intent, spec, plan and review steps (see [`specs/`](specs) and [`docs/adr/`](docs/adr))
with Claude as a pair engineer.

![Home page](docs/screenshots/home-en.jpg)

| Programmes                                      | Mobile (Georgian)                                                                         |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------- |
| ![Programmes](docs/screenshots/programs-en.jpg) | <img src="docs/screenshots/mobile-ka.jpg" width="260" alt="Mobile home page in Georgian"> |

## Features

- **Three languages** (`/ka`, `/en`, `/ru`) with hreflang, canonical URLs, sitemap, robots and
  schema.org JSON-LD (Course, BreadcrumbList).
- **Database-driven content**: programmes, modules, outcomes, principles, pages and site settings
  live in normalized Supabase tables (unique id + slug, short and long info per entity).
- **Auth and roles**: email/password sign-up with NIST-style password rules and password reset.
  Accounts are _general_ (individual or organization), _military_ (rank, unit, position and an
  ID-card photo in a private storage bucket) or _admin_.
- **Approval workflow**: every new account starts as `pending`; members-only content opens after
  an admin approves it. Admin actions are recorded in an audit log.
- **Security**: Row Level Security and column grants in Postgres, server-side session checks in
  the Next.js proxy, service-role key used only on the server, security headers.
- **Admin panel**: approve or reject accounts, review military verification, and manage a photo
  library (EXIF and GPS data stripped with `sharp` on upload).
- **Design**: dark "tactical" visual language, CSS-only motion and view transitions, responsive
  down to small phones.

## Tech stack

| Area       | Tools                                                                |
| ---------- | -------------------------------------------------------------------- |
| Framework  | Next.js 16 (App Router, Server Components, Server Actions), React 19 |
| Language   | TypeScript                                                           |
| Styling    | Tailwind CSS 4, Base UI / shadcn components, lucide icons            |
| Backend    | Supabase (Postgres, Auth, Storage, RLS)                              |
| Validation | Zod                                                                  |
| Testing    | Vitest (unit), Playwright (end-to-end)                               |
| Quality    | ESLint, Prettier, TypeScript                                         |
| Hosting    | Vercel (auto-deploys from `main`)                                    |

## Getting started

```bash
pnpm install
cp .env.example .env.local   # fill in your Supabase URL and keys
pnpm dev                     # http://localhost:3000
```

Apply the SQL files in [`supabase/migrations/`](supabase/migrations) to your Supabase project,
then seed the content:

```bash
node --env-file=.env.local scripts/seed-content.mjs
```

Quality gate: `pnpm check` (typecheck, lint, format check and unit tests).

## Environment variables

| Name                                   | Where           | Purpose                               |
| -------------------------------------- | --------------- | ------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | client + server | Supabase project URL                  |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | client + server | Public key, protected by RLS          |
| `SUPABASE_SERVICE_ROLE_KEY`            | server only     | Admin actions; never exposed to users |
| `NEXT_PUBLIC_SITE_URL`                 | client + server | Public origin for canonical/OG links  |

## Project structure

```
src/app/[lang]/     localized routes (home, programs, principles, auth, account, admin)
src/lib/            data access, auth, SEO, media processing, Supabase clients
supabase/           SQL migrations and seed content
specs/, docs/adr/   feature specs and architecture decision records
```
