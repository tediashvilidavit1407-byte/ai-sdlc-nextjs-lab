import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { TopoBackground } from "@/components/landing/topo-background";

export type Crumb = { label: string; href?: string };

/** Header band for inner pages: breadcrumb, eyebrow, title and lead. */
export function PageHero({
  crumbs,
  eyebrow,
  title,
  lead,
  children,
}: {
  crumbs: Crumb[];
  eyebrow?: ReactNode;
  title: string;
  lead?: string;
  children?: ReactNode;
}) {
  return (
    <section className="relative isolate overflow-hidden border-b border-border">
      <div aria-hidden="true" className="bg-grid absolute inset-0 -z-20" />
      <TopoBackground className="drift absolute inset-0 -z-10 h-full w-full text-olive" />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,oklch(0.8_0.105_82/0.14),transparent_55%)]"
      />
      <div className="mx-auto max-w-6xl px-5 pt-10 pb-16 sm:pb-20">
        <Breadcrumbs crumbs={crumbs} />
        {eyebrow ? <div className="mt-12">{eyebrow}</div> : <div className="mt-12" />}
        <h1 className="enter-lcp mt-6 max-w-4xl font-heading text-3xl leading-[1.1] font-semibold text-balance break-words sm:text-5xl">
          {title}
        </h1>
        {lead ? (
          <p className="mt-6 max-w-3xl text-lg leading-relaxed text-pretty text-muted-foreground">
            {lead}
          </p>
        ) : null}
        {children}
      </div>
    </section>
  );
}

export function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1.5 font-mono text-xs text-muted-foreground">
        {crumbs.map((crumb, i) => (
          <li key={crumb.label} className="flex items-center gap-1.5">
            {i > 0 ? <ChevronRight className="size-3" aria-hidden="true" /> : null}
            {crumb.href ? (
              <Link href={crumb.href} className="hover:text-foreground">
                {crumb.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-brass">
                {crumb.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
