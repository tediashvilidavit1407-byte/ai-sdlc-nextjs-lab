import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { MediaItem } from "@/lib/media/schema";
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
  cover,
  headingLevel = "h3",
}: {
  lang: Locale;
  program: ProgramCardData;
  cta: string;
  cover?: MediaItem;
  /** h2 directly under the page h1 (/programs), h3 under a section h2 (home). */
  headingLevel?: "h2" | "h3";
}) {
  const Heading = headingLevel;
  return (
    <article
      data-program-id={program.id}
      className="lift group relative flex flex-col overflow-hidden rounded-sm border border-border bg-card p-7 focus-within:border-brass/60 hover:border-brass/50"
    >
      {cover ? (
        <div className="relative -mx-7 -mt-7 mb-6 aspect-[16/9] overflow-hidden bg-ink">
          <Image
            src={cover.src}
            alt={cover.alt}
            fill
            sizes="(min-width: 1024px) 370px, 100vw"
            placeholder="blur"
            blurDataURL={cover.blurDataUrl}
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-card to-transparent" />
        </div>
      ) : null}
      <div className="flex items-start justify-between">
        <span className="grid size-11 place-items-center rounded-sm bg-olive/60 text-brass">
          <ProgramIcon name={program.icon} className="size-5" />
        </span>
        {/* Decorative watermark number: drawn via CSS so it is not text for contrast checks or screen readers. */}
        <span
          aria-hidden="true"
          data-code={program.code}
          className="font-mono text-3xl text-foreground/10 before:content-[attr(data-code)]"
        />
      </div>
      <Heading className="mt-6 font-heading text-2xl font-semibold">
        <Link
          href={`/${lang}/programs/${program.slug}`}
          className="outline-none after:absolute after:inset-0 after:content-['']"
        >
          {program.title}
        </Link>
      </Heading>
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
