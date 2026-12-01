# 003 · Programs ცხრილი მენტორის მოდელით (short_info / long_info)

- თარიღი: 2026-12-01 · მოთხოვნა: Davit, მენტორის (პროგრამისტი) განმარტების მიხედვით

## Intent

Programs გვერდი და Program Card ბაზაზე დაფუძნებული (დინამიური) უნდა იყოს მენტორის მოდელით:
ცხრილი, სადაც თითოეულ პროგრამას აქვს უნიკალური `id` და უნიკალური `slug`, ხოლო სვეტებში
ინახება ბარათის მოკლე ინფორმაცია (`short_info`) და დეტალური გრძელი ინფორმაცია (`long_info`).
ბარათები მხოლოდ `short_info`-ს ითხოვს; ბარათზე დაჭერით URL ხდება `/programs/[slug]`,
სადაც slug-ით იტვირთება `long_info`. API ცხრილებს ელაპარაკება და ინფორმაციას ითხოვს.

## შედარება: მენტორის მოდელი ↔ რაც უკვე იყო

| მენტორის მოთხოვნა                         | 001-ის შემდეგ          | 003-ში                                             |
| -------------------------------------- | ---------------------- | -------------------------------------------------- |
| `programs` ცხრილი, ერთი row = პროგრამა | ✅ უკვე იყო            | —                                                  |
| უნიკალური `id`                         | ✅ (uuid)              | —                                                  |
| უნიკალური `slug`                       | ✅ (unique + check)    | —                                                  |
| ბარათის მოკლე ტექსტი                   | ⚠ ერქვა `summary`      | ✅ `short_info`                                    |
| დეტალური გრძელი ტექსტი                 | ⚠ ერქვა `overview`     | ✅ `long_info`                                     |
| ბარათები ითხოვს მხოლოდ მოკლე ინფოს     | ❌ ყველა სვეტს ითხოვდა | ✅ `getProgramCards`: `title, lead, short_info`    |
| დაჭერა → `/programs/[slug]`            | ✅ უკვე იყო            | —                                                  |
| slug-ით long info                      | ✅ (`getProgram`)      | ✅ `getProgramBySlug` (სახელი გამოხატავს მოდელს)   |
| API, რომელიც ცხრილებს ელაპარაკება      | ⚠ მხოლოდ სერვერის ფენა | ✅ `GET /api/programs`, `GET /api/programs/[slug]` |

## ერთი განსხვავება მენტორის მოდელიდან (და რატომ)

საიტი სამენოვანია (ka/en/ru). ტექსტები ცალკე ცხრილშია `program_translations`
(`program_id` + `locale` → `short_info`, `long_info`, ...), რომ ერთი პროგრამის სამი ენა სამ
სხვადასხვა row-ად არ გაიმეოროს `programs`-ში. ეს იგივე მოდელია, უბრალოდ ენების მიხედვით ნორმალიზებული.

## Plan / Todo

- [x] მიგრაცია `20261201170000_programs_short_long_info.sql` (rename + comments, განმეორებით უსაფრთხო)
- [x] seed: `summary` → `short_info`, `overview` → `long_info`
- [x] `src/lib/programs/schema.ts`: `ProgramCard` (short) და `Program` (long)
- [x] `src/lib/programs/queries.ts`: `getProgramCards`, `getProgramBySlug`, `getProgramSlugs`
- [x] `ProgramCard` კომპონენტი: მხოლოდ short info
- [x] API: `/api/programs?lang=ka`, `/api/programs/[slug]?lang=ka`
- [x] ტესტები (20), build
- [ ] მიგრაციის გაშვება Supabase-ში (Supabase-ის სესია Chrome-ში ამოიწურა; საჭიროა Davit-ის შესვლა)
