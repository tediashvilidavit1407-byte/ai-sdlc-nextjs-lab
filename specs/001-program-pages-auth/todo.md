# Todo · 001 პროგრამების დინამიური გვერდები + ავტორიზაცია

> იწყება მხოლოდ intent, spec და ADR-ების დასტურის შემდეგ.

- [ ] ADR-0002 და ADR-0003 → accepted
- [ ] `supabase/migrations/0001_programs.sql`: ცხრილები, RLS, ინდექსები
- [ ] `supabase/seed.sql`: 3 პროგრამა × ka / en / ru, სრული შინაარსი
- [ ] `src/lib/programs/`: მონაცემთა ფენა, Zod სქემა, ტესტები
- [ ] `/[lang]/programs` და `/[lang]/programs/[slug]`: generateStaticParams, notFound, metadata
- [ ] Landing ბარათები პროგრამის გვერდების ბმულებად
- [ ] `SiteHeader`: ნავიგაცია, ენა, შესვლა/რეგისტრაცია, მობილური მენიუ
- [ ] Auth Server Actions: signUp, signIn, signOut; `/auth/confirm`
- [ ] `/[lang]/login`, `/[lang]/register`, `/[lang]/account`
- [ ] auth-ის ტექსტები სამ ენაზე
- [ ] `sitemap.ts` და hreflang
- [ ] unit ტესტები; Playwright e2e (ბრაუზერის დაყენება დასტურით)
- [ ] `pnpm check`, `pnpm build`, სქრინშოტები
