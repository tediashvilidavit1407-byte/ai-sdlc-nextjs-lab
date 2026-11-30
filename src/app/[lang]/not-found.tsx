import Link from "next/link";
import { Crosshair } from "lucide-react";
import { lang as rootLang } from "next/root-params";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { defaultLocale, hasLocale } from "@/i18n/config";
import { getDictionary } from "./dictionaries";

/** Localized 404 inside the site layout (header, footer, language). */
export default async function NotFound() {
  const value = await rootLang();
  const lang = value && hasLocale(value) ? value : defaultLocale;
  const t = await getDictionary(lang);

  return (
    <main id="main" className="flex flex-1 items-center">
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <Crosshair className="mx-auto size-12 text-brass/70" aria-hidden="true" />
        <p className="mt-6 font-mono text-sm text-brass">404</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold sm:text-4xl">{t.notFound.title}</h1>
        <p className="mt-4 text-muted-foreground">{t.notFound.text}</p>
        <Link
          href={`/${lang}`}
          className={cn(buttonVariants({ size: "lg" }), "mt-8 h-11 rounded-md px-5")}
        >
          {t.notFound.home}
        </Link>
      </div>
    </main>
  );
}
