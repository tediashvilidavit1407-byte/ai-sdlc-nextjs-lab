import Link from "next/link";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";

/** Tabs between the admin sections. */
export function AdminNav({
  lang,
  current,
  labels,
  openContacts = 0,
  recentErrors = 0,
}: {
  lang: Locale;
  current: "users" | "media" | "contacts" | "bot" | "health";
  labels: {
    users: string;
    photos: string;
    contacts: string;
    bot: string;
    health: string;
    /** Screen-reader text for the badge, e.g. "(3 open)"; "{count}" is replaced. */
    contactsOpen?: string;
    /** Screen-reader text for the health badge, e.g. "(2 new errors)"; "{count}" is replaced. */
    healthErrorsNew?: string;
  };
  /** Unhandled contact requests; the badge is hidden at 0. */
  openContacts?: number;
  /** Distinct errors in the last 24 hours; the badge on the Health tab is hidden at 0. */
  recentErrors?: number;
}) {
  const tabs = [
    { key: "users", href: `/${lang}/admin`, label: labels.users },
    { key: "contacts", href: `/${lang}/admin/contacts`, label: labels.contacts },
    { key: "media", href: `/${lang}/admin/media`, label: labels.photos },
    { key: "bot", href: `/${lang}/admin/bot`, label: labels.bot },
    { key: "health", href: `/${lang}/admin/health`, label: labels.health },
  ] as const;
  return (
    <nav aria-label="Admin" className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-b border-border">
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          aria-current={tab.key === current ? "page" : undefined}
          className={cn(
            "-mb-px border-b-2 pb-3 text-sm font-medium",
            tab.key === current
              ? "border-brass text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {tab.label}
          {tab.key === "contacts" && openContacts > 0 ? (
            <>
              <span
                aria-hidden="true"
                className="ml-2 inline-block min-w-5 rounded-full bg-brass px-1.5 py-0.5 text-center text-xs leading-none font-semibold text-background"
              >
                {openContacts}
              </span>
              <span className="sr-only">
                {" "}
                {(labels.contactsOpen ?? "({count} open)").replace("{count}", String(openContacts))}
              </span>
            </>
          ) : null}
          {tab.key === "health" && recentErrors > 0 ? (
            <>
              <span
                aria-hidden="true"
                className="ml-2 inline-block min-w-5 rounded-full bg-destructive px-1.5 py-0.5 text-center text-xs leading-none font-semibold text-background"
              >
                {recentErrors}
              </span>
              <span className="sr-only">
                {" "}
                {(labels.healthErrorsNew ?? "({count} new errors)").replace(
                  "{count}",
                  String(recentErrors),
                )}
              </span>
            </>
          ) : null}
        </Link>
      ))}
    </nav>
  );
}
