import Link from "next/link";
import { cn } from "@/lib/utils";
import { localeLabels, locales, type Locale } from "@/i18n/config";

export function LanguageSwitcher({ current, label }: { current: Locale; label: string }) {
  return (
    <nav
      aria-label={label}
      className="flex items-center gap-1 rounded-md border border-border p-0.5"
    >
      {locales.map((locale) => (
        <Link
          key={locale}
          href={`/${locale}`}
          hrefLang={locale}
          lang={locale}
          aria-current={locale === current ? "page" : undefined}
          title={localeLabels[locale].name}
          className={cn(
            "rounded px-2.5 py-1 font-mono text-xs font-medium transition-colors",
            locale === current
              ? "bg-brass text-ink"
              : "text-muted-foreground hover:bg-accent hover:text-foreground",
          )}
        >
          {localeLabels[locale].short}
        </Link>
      ))}
    </nav>
  );
}
