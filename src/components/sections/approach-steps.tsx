import type { PageItem } from "@/lib/pages/schema";
import { ItemIcon } from "./item-icon";

/** The training approach steps (rows of the `approach` page in the database). */
export function ApproachSteps({ steps }: { steps: PageItem[] }) {
  return (
    <ol className="relative grid gap-10 md:grid-cols-4 md:gap-6">
      <span
        aria-hidden="true"
        className="absolute top-5 right-0 left-0 hidden border-t border-dashed border-brass/40 md:block"
      />
      {steps.map((step, i) => (
        <li key={step.key} className="relative">
          <span className="relative grid size-10 place-items-center rounded-full border border-brass/60 bg-background text-brass">
            <ItemIcon icon={step.icon} className="size-4" />
          </span>
          <p className="mt-5 font-mono text-xs text-muted-foreground">
            {String(i + 1).padStart(2, "0")}
          </p>
          <h3 className="mt-1 font-heading text-xl font-semibold">{step.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.shortInfo}</p>
        </li>
      ))}
    </ol>
  );
}
