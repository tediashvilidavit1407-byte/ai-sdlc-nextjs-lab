import type { Dictionary } from "@/app/[lang]/dictionaries";

export function SiteFooter({ t }: { t: Dictionary }) {
  return (
    <footer className="border-t border-border py-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>
          © 2026 {t.brand.name}. {t.footer.rights}
        </p>
        <p className="caps font-mono text-xs">{t.brand.tagline}</p>
      </div>
    </footer>
  );
}
