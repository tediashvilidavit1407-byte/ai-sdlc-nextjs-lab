import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  className,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  className?: string;
}) {
  return (
    <div className={cn("reveal max-w-3xl", className)}>
      <p className="caps flex items-center gap-3 font-mono text-xs text-brass">
        <span aria-hidden="true" className="hairline reveal-line h-px w-10" />
        {eyebrow}
      </p>
      <h2 className="mt-4 font-heading text-2xl leading-tight font-semibold text-balance break-words sm:text-4xl">
        {title}
      </h2>
      {subtitle ? (
        <p className="mt-4 text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}
