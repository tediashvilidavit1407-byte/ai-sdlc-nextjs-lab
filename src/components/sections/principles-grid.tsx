import Link from "next/link";
import { ArrowRight, Crosshair } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";
import type { Principle } from "@/lib/principles/schema";

/** Grid of the Mission Command principles; each cell links to its own page. */
export function PrinciplesGrid({
  lang,
  principles,
  readMore,
}: {
  lang: Locale;
  principles: Principle[];
  readMore: string;
}) {
  return (
    <ol className="grid gap-px overflow-hidden rounded-sm border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
      {principles.map((p, i) => (
        <li
          key={p.slug}
          className={cn(
            "group relative bg-background/95 p-6 transition-colors focus-within:bg-card hover:bg-card",
            i === principles.length - 1 &&
              principles.length % 2 === 1 &&
              "sm:col-span-2 lg:col-span-1",
          )}
        >
          <span className="font-mono text-xs text-brass">{String(i + 1).padStart(2, "0")}</span>
          <h3 className="mt-3 font-heading text-lg font-semibold">
            <Link
              href={`/${lang}/principles/${p.slug}`}
              className="outline-none after:absolute after:inset-0 after:content-['']"
            >
              {p.title}
            </Link>
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.summary}</p>
          <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-brass">
            {readMore}
            <ArrowRight
              className="size-3.5 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </span>
        </li>
      ))}
      {principles.length % 4 !== 0 ? (
        <li
          aria-hidden="true"
          className="hidden bg-brass/10 p-6 lg:flex lg:items-end lg:justify-end"
          style={{ gridColumn: `span ${4 - (principles.length % 4)}` }}
        >
          <Crosshair className="size-10 text-brass/50" />
        </li>
      ) : null}
    </ol>
  );
}
