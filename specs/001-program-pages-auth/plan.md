# Plan · 001 პროგრამების დინამიური გვერდები + ავტორიზაცია

- სტატუსი: draft (იწყება spec-ის დასტურის შემდეგ)
- ორკესტრაცია (ეტაპი 5-ის პრინციპით): კოდი Sonnet 5.5 (high effort), არქიტექტურა და რევიუ Opus 5.5.

## ნაბიჯები

| #   | ნაბიჯი                                          | ფაილები                                                                       | მტკიცებულება                           |
| --- | ----------------------------------------------- | ----------------------------------------------------------------------------- | -------------------------------------- |
| 1   | ADR-0002 და ADR-0003 → accepted                 | `docs/adr/`                                                                   | Davit-ის დასტური                       |
| 2   | ბაზის სქემა, RLS, seed (3 პროგრამა × 3 ენა)     | `supabase/migrations/*.sql`, `supabase/seed.sql`                              | საჯარო key-ით `select` მუშაობს         |
| 3   | მონაცემთა ფენა, ტიპები, ქეში                    | `src/lib/programs/*`                                                          | unit ტესტები                           |
| 4   | `/[lang]/programs` და `/[lang]/programs/[slug]` | `src/app/[lang]/programs/**`                                                  | build: 9 სტატიკური გვერდი; 404 ტესტი   |
| 5   | Landing ბარათები ბმულებად; landing-ის შემცირება | `src/app/[lang]/page.tsx`, dictionaries                                       | e2e: ბარათიდან გადასვლა                |
| 6   | Header: ნავიგაცია, ენა, შესვლა/რეგისტრაცია      | `src/components/site-header.tsx`                                              | დესკტოპ და მობილური სქრინშოტები        |
| 7   | Auth: login / register / confirm / logout       | `src/app/[lang]/(auth)/**`, `src/app/auth/confirm/route.ts`, `src/lib/auth/*` | e2e: რეგისტრაცია → შესვლა → გასვლა     |
| 8   | დაცული `/account`                               | `src/app/[lang]/account/page.tsx`                                             | e2e: არაავტორიზებული შესვლაზე გადადის  |
| 9   | SEO: metadata, sitemap, hreflang                | `src/app/sitemap.ts`                                                          | build output                           |
| 10  | კარიბჭეები და რევიუ                             | `REVIEW.md`                                                                   | `pnpm check`, `pnpm build`, Playwright |

## რისკები

- Cache Components + Supabase cookies: საჯარო მონაცემები cookie-ის გარეშე კლიენტით იკითხება, რომ გვერდი სტატიკური დარჩეს.
- ელ-ფოსტის დადასტურება: Supabase-ის ნაგულისხმევ SMTP-ს ლიმიტი აქვს; დემოსთვის საკმარისია.
- Supabase Dashboard-ში Site URL და Redirect URL (`http://localhost:3000`) უნდა გაიწეროს.
- Playwright ბრაუზერის ჩამოტვირთვა (~150 MB) e2e ტესტებისთვის: Davit-ის დასტურით.
