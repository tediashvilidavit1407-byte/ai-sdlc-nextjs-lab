"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { hasLocale, localeLabels, locales, type Locale } from "@/i18n/config";

/** Swaps the locale segment of the current path, so switching language keeps the page. */
export function localizedPath(pathname: string, locale: Locale): string {
  const parts = pathname.split("/");
  if (parts[1] && hasLocale(parts[1])) parts[1] = locale;
  else parts.splice(1, 0, locale);
  return parts.join("/").replace(/\/$/, "") || `/${locale}`;
}

export function LanguageSwitcher(props: { current: Locale; label: string; static?: boolean }) {
  return props.static ? (
    <Switcher {...props} pathname={`/${props.current}`} />
  ) : (
    <LiveSwitcher {...props} />
  );
}

function LiveSwitcher(props: { current: Locale; label: string }) {
  return <Switcher {...props} pathname={usePathname() ?? `/${props.current}`} />;
}

function Switcher({
  current,
  label,
  pathname,
}: {
  current: Locale;
  label: string;
  pathname: string;
}) {
  return (
    <nav
      aria-label={label}
      className="flex items-center gap-1 rounded-md border border-border p-0.5"
    >
      {locales.map((locale) => (
        <Link
          key={locale}
          href={localizedPath(pathname, locale)}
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
