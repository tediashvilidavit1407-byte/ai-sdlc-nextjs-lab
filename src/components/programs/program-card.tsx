import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { ProgramCard as ProgramCardData } from "@/lib/programs/schema";
import { ProgramIcon } from "./program-icon";

/**
 * Program card: renders only the short info from the database.
 * Clicking it opens /[lang]/programs/[slug], where the long info is loaded by slug.
 */
export function ProgramCard({
  lang,
  program,
  cta,
}: {
  lang: Locale;
  program: ProgramCardData;
  cta: string;
}) {
  return (
    <article
      data-program-id={program.id}
      className="group relative flex flex-col rounded-sm border border-border bg-card p-7 transition-colors focus-within:border-brass/60 hover:border-brass/50"
    >
      <div className="flex items-start justify-between">
        <span className="grid size-11 place-items-center rounded-sm bg-olive/60 text-brass">
          <ProgramIcon name={program.icon} className="size-5" />
        </span>
        <span className="font-mono text-3xl text-foreground/10">{program.code}</span>
      </div>
      <h3 className="mt-6 font-heading text-2xl font-semibold">
        <Link
          href={`/${lang}/programs/${program.slug}`}
          className="outline-none after:absolute after:inset-0 after:content-['']"
        >
          {program.title}
        </Link>
      </h3>
      <p className="mt-1 text-sm font-medium text-brass">{program.lead}</p>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{program.shortInfo}</p>
      <span className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-medium text-brass">
        {cta}
        <ArrowRight
          className="size-4 transition-transform group-hover:translate-x-1"
          aria-hidden="true"
        />
      </span>
    </article>
  );
}
