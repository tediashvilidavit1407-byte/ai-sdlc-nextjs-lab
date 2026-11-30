import { ClipboardCheck, GraduationCap, Map, RefreshCcw } from "lucide-react";
import type { Dictionary } from "@/app/[lang]/dictionaries";

const icons = [ClipboardCheck, GraduationCap, Map, RefreshCcw];

/** The four steps of the training approach (assess, train, exercise, review). */
export function ApproachSteps({ steps }: { steps: Dictionary["approach"]["steps"] }) {
  return (
    <ol className="relative grid gap-10 md:grid-cols-4 md:gap-6">
      <span
        aria-hidden="true"
        className="absolute top-5 right-0 left-0 hidden border-t border-dashed border-brass/40 md:block"
      />
      {steps.map((step, i) => {
        const Icon = icons[i % icons.length];
        return (
          <li key={step.title} className="relative">
            <span className="relative grid size-10 place-items-center rounded-full border border-brass/60 bg-background text-brass">
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <p className="mt-5 font-mono text-xs text-muted-foreground">
              {String(i + 1).padStart(2, "0")}
            </p>
            <h3 className="mt-1 font-heading text-xl font-semibold">{step.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
          </li>
        );
      })}
    </ol>
  );
}
