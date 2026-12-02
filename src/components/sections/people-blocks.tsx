import { CalendarDays, MapPin, Quote, UserRound } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Faq, Session, Testimonial, Trainer } from "@/lib/people/queries";

/**
 * Blocks for content that lives in Supabase but may still be empty.
 * Each block renders nothing until published rows exist in its table.
 */

export function TrainersBlock({ title, trainers }: { title: string; trainers: Trainer[] }) {
  if (trainers.length === 0) return null;
  return (
    <section className="border-t border-border py-16">
      <div className="mx-auto max-w-6xl px-5">
        <h2 className="font-heading text-2xl font-semibold">{title}</h2>
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {trainers.map((tr) => (
            <li key={tr.slug} className="rounded-sm border border-border bg-card p-6">
              <div className="flex items-center gap-4">
                {tr.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- external URLs from the CMS
                  <img
                    src={tr.photoUrl}
                    alt=""
                    className="size-14 rounded-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <span className="grid size-14 place-items-center rounded-full bg-olive/60 text-brass">
                    <UserRound className="size-6" aria-hidden="true" />
                  </span>
                )}
                <div>
                  <p className="font-heading text-lg font-semibold">{tr.name}</p>
                  <p className="text-sm text-brass">{tr.role}</p>
                </div>
              </div>
              {tr.shortInfo ? (
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{tr.shortInfo}</p>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function SessionsBlock({
  lang,
  texts,
  sessions,
}: {
  lang: Locale;
  texts: { sessions: string; seats: string; sessionFull: string; modes: Record<string, string> };
  sessions: Session[];
}) {
  if (sessions.length === 0) return null;
  const date = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric" });
  return (
    <section className="border-t border-border py-16">
      <div className="mx-auto max-w-6xl px-5">
        <h2 className="font-heading text-2xl font-semibold">{texts.sessions}</h2>
        <ul className="mt-8 divide-y divide-border rounded-sm border border-border bg-card">
          {sessions.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-x-8 gap-y-2 px-6 py-4">
              <span className="flex items-center gap-2 font-medium">
                <CalendarDays className="size-4 text-brass" aria-hidden="true" />
                {date.format(new Date(s.startsOn))}
                {s.endsOn ? ` – ${date.format(new Date(s.endsOn))}` : ""}
              </span>
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="size-4" aria-hidden="true" />
                {[s.city, s.venue].filter(Boolean).join(", ")}
              </span>
              <span className="text-sm text-muted-foreground">
                {texts.modes[s.courseMode] ?? s.courseMode}
              </span>
              <span className="ml-auto text-sm font-medium text-brass">
                {s.status === "full"
                  ? texts.sessionFull
                  : s.seatsTotal
                    ? texts.seats.replace("{n}", String(s.seatsTotal))
                    : null}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function TestimonialsBlock({ title, items }: { title: string; items: Testimonial[] }) {
  if (items.length === 0) return null;
  return (
    <section className="border-t border-border bg-card/40 py-16">
      <div className="mx-auto max-w-6xl px-5">
        <h2 className="font-heading text-2xl font-semibold">{title}</h2>
        <ul className="mt-8 grid gap-6 md:grid-cols-2">
          {items.map((q) => (
            <li key={q.id}>
              <figure className="h-full rounded-sm border border-border bg-card p-6">
                <Quote className="size-6 text-brass/70" aria-hidden="true" />
                <blockquote className="mt-3 leading-relaxed">{q.quote}</blockquote>
                <figcaption className="mt-4 text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">{q.author}</span>
                  {q.role ? `, ${q.role}` : ""}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function FaqBlock({ title, faqs }: { title: string; faqs: Faq[] }) {
  if (faqs.length === 0) return null;
  return (
    <section className="py-16">
      <div className="mx-auto max-w-3xl px-5">
        <h2 className="font-heading text-2xl font-semibold">{title}</h2>
        <div className="mt-8 divide-y divide-border rounded-sm border border-border bg-card">
          {faqs.map((f) => (
            <details key={f.slug} className="group px-6 py-4">
              <summary className="cursor-pointer list-none font-medium group-open:text-brass marker:hidden">
                {f.question}
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
