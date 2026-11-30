import type { ReactNode } from "react";
import { TopoBackground } from "@/components/landing/topo-background";

/** Centered card layout shared by the login and register pages. */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <main id="main" className="relative isolate flex-1 overflow-hidden">
      <div aria-hidden="true" className="bg-grid absolute inset-0 -z-20" />
      <TopoBackground className="absolute inset-0 -z-10 h-full w-full text-olive" />
      <div className="mx-auto flex max-w-md flex-col px-5 py-16 sm:py-24">
        <div className="rounded-sm border border-border bg-card/90 p-7 backdrop-blur-sm sm:p-9">
          <h1 className="font-heading text-2xl font-semibold sm:text-3xl">{title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">{footer}</p>
      </div>
    </main>
  );
}
