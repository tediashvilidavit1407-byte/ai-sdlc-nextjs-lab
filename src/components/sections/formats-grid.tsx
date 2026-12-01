import { ArrowRight } from "lucide-react";
import type { PageItem } from "@/lib/pages/schema";
import { Corners } from "./corners";
import { ItemIcon } from "./item-icon";

/** Training formats (rows of kind "format" of the `formats` page). */
export function FormatsGrid({ items }: { items: PageItem[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.key} className="rounded-sm border border-border bg-card p-6">
          <ItemIcon icon={item.icon} className="size-5 text-brass" />
          <h3 className="mt-4 font-heading text-lg font-semibold">{item.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.shortInfo}</p>
        </div>
      ))}
    </div>
  );
}

/** Target audience (rows of kind "audience" of the `formats` page). */
export function AudienceCard({ title, audience }: { title: string; audience: PageItem[] }) {
  return (
    <aside className="relative self-start rounded-sm border border-brass/30 bg-olive/25 p-8">
      <Corners />
      <h3 className="caps font-mono text-xs text-brass">{title}</h3>
      <ul className="mt-6 space-y-4">
        {audience.map((who) => (
          <li key={who.key} className="flex gap-3 text-base leading-snug">
            <ArrowRight className="mt-0.5 size-4 shrink-0 text-brass" aria-hidden="true" />
            {who.title}
          </li>
        ))}
      </ul>
    </aside>
  );
}
