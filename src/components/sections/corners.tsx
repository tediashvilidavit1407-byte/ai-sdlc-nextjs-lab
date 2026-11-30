import { cn } from "@/lib/utils";

/** Corner brackets, like a targeting reticle frame. Parent must be `relative`. */
export function Corners() {
  const base = "pointer-events-none absolute size-4 border-brass";
  return (
    <div aria-hidden="true">
      <span className={cn(base, "-top-1.5 -left-1.5 border-t-2 border-l-2")} />
      <span className={cn(base, "-top-1.5 -right-1.5 border-t-2 border-r-2")} />
      <span className={cn(base, "-bottom-1.5 -left-1.5 border-b-2 border-l-2")} />
      <span className={cn(base, "-right-1.5 -bottom-1.5 border-r-2 border-b-2")} />
    </div>
  );
}
