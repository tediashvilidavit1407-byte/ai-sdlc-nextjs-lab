import Link from "next/link";
import { Crosshair, Menu } from "lucide-react";
import { Suspense } from "react";
import { GuestButtons, HeaderAuth } from "@/components/site/header-auth";
import { LanguageSwitcher } from "@/components/landing/language-switcher";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";

/** Site-wide header shared by every page under /[lang]. Every nav item is a real, indexable page. */
export function SiteHeader({
  lang,
  t,
  brandName,
}: {
  lang: Locale;
  t: Dictionary;
  brandName: string;
}) {
  const navItems = [
    { href: `/${lang}/programs`, label: t.nav.programs },
    { href: `/${lang}/principles`, label: t.nav.principles },
    { href: `/${lang}/approach`, label: t.nav.approach },
    { href: `/${lang}/formats`, label: t.nav.formats },
    { href: `/${lang}/contact`, label: t.nav.contact },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5">
        <div className="flex items-center gap-2">
          {/* Mobile menu: native <details>, works without JavaScript. */}
          <details className="group relative lg:hidden">
            <summary
              aria-label={t.nav.menu}
              className="grid size-9 cursor-pointer list-none place-items-center rounded-md border border-border text-foreground [&::-webkit-details-marker]:hidden"
            >
              <Menu className="size-4" aria-hidden="true" />
            </summary>
            <nav
              aria-label={t.nav.menu}
              className="absolute top-12 left-0 z-50 w-64 rounded-sm border border-border bg-card p-2 shadow-xl"
            >
              <ul>
                {navItems.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="block rounded-sm px-3 py-2.5 text-sm hover:bg-accent"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </details>
          <Link href={`/${lang}`} aria-label={brandName} className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="grid size-8 place-items-center rounded-sm border border-brass/60 text-brass"
            >
              <Crosshair className="size-4" />
            </span>
            <span className="hidden font-heading text-sm leading-tight font-semibold xl:block">
              {brandName}
            </span>
          </Link>
        </div>
        <nav aria-label="Main" className="hidden items-center gap-6 lg:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          {/* usePathname() is URL data: keep it behind Suspense so shells stay static. */}
          <Suspense fallback={<LanguageSwitcher current={lang} label={t.nav.language} static />}>
            <LanguageSwitcher current={lang} label={t.nav.language} />
          </Suspense>
          <Suspense fallback={<GuestButtons lang={lang} t={t} />}>
            <HeaderAuth lang={lang} t={t} />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
