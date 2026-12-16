import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/i18n/config";
import { publicClient } from "@/lib/supabase/public";

/**
 * Content Davit adds later: trainers, sessions, testimonials, FAQ.
 * The tables exist; every query returns [] until published rows are added,
 * and the UI blocks that use them render nothing while empty.
 */

export type Trainer = {
  slug: string;
  photoUrl: string | null;
  name: string;
  role: string;
  shortInfo: string;
};
export type Session = {
  id: string;
  startsOn: string;
  endsOn: string | null;
  courseMode: string;
  seatsTotal: number | null;
  status: string;
  city: string;
  venue: string;
};
export type Testimonial = { id: string; quote: string; author: string; role: string };
export type Faq = { slug: string; category: string; question: string; answer: string };

type Tr = Record<string, string>;
const first = (rows: unknown) => ((rows as Tr[] | null) ?? [])[0];

function soft<T>(label: string, error: { message: string } | null, rows: T[]): T[] {
  if (error) {
    console.warn(`[${label}] ${error.message}; showing nothing.`);
    return [];
  }
  return rows;
}

export async function getProgramTrainers(locale: Locale, programSlug: string): Promise<Trainer[]> {
  "use cache";
  cacheTag("trainers", `programs:${programSlug}`);
  cacheLife("hours");

  const { data, error } = await publicClient()
    .from("trainers")
    .select(
      "slug, photo_url, sort_order, trainer_translations!inner(name, role, short_info), program_trainers!inner(programs!inner(slug))",
    )
    .eq("trainer_translations.locale", locale)
    .eq("program_trainers.programs.slug", programSlug)
    .order("sort_order");
  return soft(
    "trainers",
    error,
    (data ?? []).map((r) => {
      const t = first(r.trainer_translations);
      return {
        slug: r.slug,
        photoUrl: r.photo_url,
        name: t.name,
        role: t.role,
        shortInfo: t.short_info,
      };
    }),
  );
}

/** All published trainers of a locale, with the slugs of the programs they teach (site bot). */
export async function getTrainers(
  locale: Locale,
): Promise<(Trainer & { programSlugs: string[] })[]> {
  "use cache";
  cacheTag("trainers");
  cacheLife("hours");

  const { data, error } = await publicClient()
    .from("trainers")
    .select(
      "slug, photo_url, sort_order, trainer_translations!inner(name, role, short_info), program_trainers(programs(slug))",
    )
    .eq("trainer_translations.locale", locale)
    .order("sort_order");
  return soft(
    "trainers",
    error,
    (data ?? []).map((r) => {
      const t = first(r.trainer_translations);
      const links = (r.program_trainers ?? []) as unknown as {
        programs: { slug: string } | null;
      }[];
      return {
        slug: r.slug,
        photoUrl: r.photo_url,
        name: t.name,
        role: t.role,
        shortInfo: t.short_info,
        programSlugs: links.map((l) => l.programs?.slug).filter((s): s is string => Boolean(s)),
      };
    }),
  );
}

export async function getUpcomingSessions(locale: Locale, programSlug: string): Promise<Session[]> {
  "use cache";
  cacheTag("sessions", `programs:${programSlug}`);
  cacheLife("hours");

  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await publicClient()
    .from("sessions")
    .select(
      "id, starts_on, ends_on, course_mode, seats_total, status, session_translations!inner(city, venue), programs!inner(slug)",
    )
    .eq("session_translations.locale", locale)
    .eq("programs.slug", programSlug)
    .gte("starts_on", today)
    .neq("status", "cancelled")
    .order("starts_on");
  return soft(
    "sessions",
    error,
    (data ?? []).map((r) => {
      const t = first(r.session_translations);
      return {
        id: r.id,
        startsOn: r.starts_on,
        endsOn: r.ends_on,
        courseMode: r.course_mode,
        seatsTotal: r.seats_total,
        status: r.status,
        city: t.city,
        venue: t.venue,
      };
    }),
  );
}

export async function getTestimonials(
  locale: Locale,
  programSlug?: string,
): Promise<Testimonial[]> {
  "use cache";
  cacheTag("testimonials");
  cacheLife("hours");

  let query = publicClient()
    .from("testimonials")
    .select("id, sort_order, testimonial_translations!inner(quote, author, role), programs(slug)")
    .eq("testimonial_translations.locale", locale)
    .order("sort_order");
  if (programSlug) query = query.eq("programs.slug", programSlug);
  const { data, error } = await query;
  return soft(
    "testimonials",
    error,
    (data ?? [])
      .filter(
        (r) =>
          !programSlug || (r.programs as unknown as { slug: string } | null)?.slug === programSlug,
      )
      .map((r) => {
        const t = first(r.testimonial_translations);
        return { id: r.id, quote: t.quote, author: t.author, role: t.role };
      }),
  );
}

export async function getFaqs(locale: Locale): Promise<Faq[]> {
  "use cache";
  cacheTag("faqs");
  cacheLife("hours");

  const { data, error } = await publicClient()
    .from("faqs")
    .select("slug, category, sort_order, faq_translations!inner(question, answer)")
    .eq("faq_translations.locale", locale)
    .order("sort_order");
  return soft(
    "faqs",
    error,
    (data ?? []).map((r) => {
      const t = first(r.faq_translations);
      return { slug: r.slug, category: r.category, question: t.question, answer: t.answer };
    }),
  );
}
