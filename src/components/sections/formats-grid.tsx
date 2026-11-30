import { ArrowRight, Crosshair, MessagesSquare, Target, Users } from "lucide-react";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { Corners } from "./corners";

const icons = [Users, Target, MessagesSquare, Crosshair];

export function FormatsGrid({ items }: { items: Dictionary["formats"]["items"] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {items.map((item, i) => {
        const Icon = icons[i % icons.length];
        return (
          <div key={item.title} className="rounded-sm border border-border bg-card p-6">
            <Icon className="size-5 text-brass" aria-hidden="true" />
            <h3 className="mt-4 font-heading text-lg font-semibold">{item.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
          </div>
        );
      })}
    </div>
  );
}

export function AudienceCard({ title, audience }: { title: string; audience: string[] }) {
  return (
    <aside className="relative self-start rounded-sm border border-brass/30 bg-olive/25 p-8">
      <Corners />
      <h3 className="caps font-mono text-xs text-brass">{title}</h3>
      <ul className="mt-6 space-y-4">
        {audience.map((who) => (
          <li key={who} className="flex gap-3 text-base leading-snug">
            <ArrowRight className="mt-0.5 size-4 shrink-0 text-brass" aria-hidden="true" />
            {who}
          </li>
        ))}
      </ul>
    </aside>
  );
}
