# Todo · 001 პროგრამების დინამიური გვერდები + ავტორიზაცია

> იწყება მხოლოდ intent, spec და ADR-ების დასტურის შემდეგ.

- [x] ADR-0002 და ADR-0003 → accepted
- [x] `supabase/migrations/20261130120000_programs.sql`: ცხრილები, RLS, ინდექსები
- [x] `supabase/seed/programs.json` + `scripts/seed-programs.mjs`: 3 პროგრამა × ka / en / ru, სრული შინაარსი
- [x] `src/lib/programs/`: მონაცემთა ფენა, Zod სქემა, ტესტები
- [x] `/[lang]/programs` და `/[lang]/programs/[slug]`: generateStaticParams, notFound, metadata
- [x] Landing ბარათები პროგრამის გვერდების ბმულებად
- [x] `SiteHeader`: ნავიგაცია, ენა, შესვლა/რეგისტრაცია
- [ ] მობილური მენიუ (ნავიგაციის ბმულები მობილურზე)
- [x] Auth Server Actions: signUp, signIn, signOut; `/auth/confirm`
- [x] `/[lang]/login`, `/[lang]/register`, `/[lang]/account`
- [x] auth-ის ტექსტები სამ ენაზე
- [x] `sitemap.ts` და hreflang
- [x] unit ტესტები (11)
- [ ] Playwright e2e: ბრაუზერის (~150 MB) დაყენება Davit-ის დასტურით
- [x] `pnpm check`, `pnpm build`, სქრინშოტები
