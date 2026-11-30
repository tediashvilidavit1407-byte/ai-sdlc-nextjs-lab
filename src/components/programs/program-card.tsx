import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Program } from "@/lib/programs/schema";
import { ProgramIcon } from "./program-icon";

/** Card that links to a program's own page. Used on the landing page and the programs index. */
export function ProgramCard({
  lang,
  program,
  cta,
  showPoints = true,
}: {
  lang: Locale;
  program: Program;
  cta: string;
  showPoints?: boolean;
}) {
  return (
    <article className="group relative flex flex-col rounded-sm border border-border bg-card p-7 transition-colors focus-within:border-brass/60 hover:border-brass/50">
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
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{program.summary}</p>
      {showPoints ? (
        <ul className="mt-6 space-y-3 border-t border-border pt-6">
          {program.outcomes.slice(0, 3).map((point) => (
            <li key={point} className="flex gap-3 text-sm leading-snug">
              <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rotate-45 bg-brass" />
              {point}
            </li>
          ))}
        </ul>
      ) : null}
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
