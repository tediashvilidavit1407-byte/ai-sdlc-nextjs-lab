# ADR-0003: ავტორიზაცია (შესვლა / რეგისტრაცია)

- Status: accepted (2026-11-30, Davit)
- Date: 2026-11-30
- Deciders: Davit, Claude

## Context

Header-ში საჭიროა „შესვლა“ და „რეგისტრაცია“. Supabase უკვე დაკავშირებულია (`@supabase/ssr`, `proxy.ts`).

## Options considered

- **A. მხოლოდ UI**: ღილაკები და ფორმები ფუნქციის გარეშე. სწრაფია, მაგრამ მომხმარებელს შეცდომაში შეიყვანს.
- **B. Supabase Auth, ელ-ფოსტა და პაროლი**: Server Actions, cookie-სესიები, ელ-ფოსტის დადასტურება, დაცული `/account`.
- **C. B + OAuth (Google)**: მოხერხებულია, მაგრამ Google Cloud-ის კონფიგურაციას მოითხოვს.

## Decision

**B** ახლა, C შემდეგ ეტაპზე. პაროლის აღდგენა შემდეგ iteration-ში დაემატება.

## Consequences

- პლიუსი: რეალური ანგარიშები ჯავშნებისა და პირადი კაბინეტისთვის.
- მინუსი: Supabase Dashboard-ში Site URL და Redirect URLs (`http://localhost:3000`) უნდა გაიწეროს.
