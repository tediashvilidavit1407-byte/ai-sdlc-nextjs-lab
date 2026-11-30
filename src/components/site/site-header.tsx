import Link from "next/link";
import { Crosshair } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/landing/language-switcher";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";

/** Site-wide header shared by every page under /[lang]. */
export function SiteHeader({ lang, t }: { lang: Locale; t: Dictionary }) {
  const navItems = [
    { href: `/${lang}/programs`, label: t.nav.programs },
    { href: `/${lang}#principles`, label: t.nav.principles },
    { href: `/${lang}#approach`, label: t.nav.approach },
    { href: `/${lang}#formats`, label: t.nav.formats },
    { href: `/${lang}#contact`, label: t.nav.contact },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
        <Link href={`/${lang}`} className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid size-8 place-items-center rounded-sm border border-brass/60 text-brass"
          >
            <Crosshair className="size-4" />
          </span>
          <span className="hidden font-heading text-sm leading-tight font-semibold sm:block">
            {t.brand.name}
          </span>
        </Link>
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
        <div className="flex items-center gap-3">
          <LanguageSwitcher current={lang} label={t.nav.language} />
          <Link
            href={`/${lang}#contact`}
            className={cn(buttonVariants({ size: "lg" }), "hidden rounded-md px-4 md:inline-flex")}
          >
            {t.nav.cta}
          </Link>
        </div>
      </div>
    </header>
  );
}
