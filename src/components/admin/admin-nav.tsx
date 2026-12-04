import Link from "next/link";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";

/** Tabs between the admin sections. */
export function AdminNav({
  lang,
  current,
  labels,
}: {
  lang: Locale;
  current: "users" | "media";
  labels: { users: string; photos: string };
}) {
  const tabs = [
    { key: "users", href: `/${lang}/admin`, label: labels.users },
    { key: "media", href: `/${lang}/admin/media`, label: labels.photos },
  ] as const;
  return (
    <nav aria-label="Admin" className="mt-6 flex gap-6 border-b border-border">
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
        </Link>
      ))}
    </nav>
  );
}
