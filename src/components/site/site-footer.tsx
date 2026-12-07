import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import type { SiteSettings } from "@/lib/site/settings";

/** Footer: brand, tagline and contacts come from `site_settings` (shown only when filled in). */
export function SiteFooter({
  lang,
  t,
  site,
  year,
}: {
  lang: Locale;
  t: Dictionary;
  site: SiteSettings;
  year: number;
}) {
  const contacts = [
    site.email ? { icon: Mail, label: site.email, href: `mailto:${site.email}` } : null,
    site.phone
      ? { icon: Phone, label: site.phone, href: `tel:${site.phone.replace(/\s/g, "")}` }
      : null,
    site.address ? { icon: MapPin, label: site.address, href: undefined } : null,
  ].filter((c) => c !== null);

  return (
    <footer className="border-t border-border py-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 text-sm text-muted-foreground">
        {contacts.length > 0 ? (
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {contacts.map(({ icon: Icon, label, href }) => (
              <li key={label} className="flex items-center gap-2">
                <Icon className="size-4 text-brass" aria-hidden="true" />
                {href ? (
                  <a href={href} className="hover:text-foreground">
                    {label}
                  </a>
                ) : (
                  label
                )}
              </li>
            ))}
          </ul>
        ) : null}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {site.brandName}. {t.footer.rights}{" "}
            <Link
              href={`/${lang}/privacy`}
              className="underline-offset-4 hover:text-foreground hover:underline"
            >
              {t.footer.privacy}
            </Link>
          </p>
          <p className="caps font-mono text-xs">{site.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
