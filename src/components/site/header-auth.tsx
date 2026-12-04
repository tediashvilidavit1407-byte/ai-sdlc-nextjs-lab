import Link from "next/link";
import { LogIn, ShieldCheck, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { signOut } from "@/lib/auth/actions";
import { pendingCount } from "@/lib/admin/queries";
import { getCurrentProfile } from "@/lib/auth/profile";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/app/[lang]/dictionaries";

const base = "h-9 rounded-md px-3";

/** Log in / Register buttons for guests. Also the static fallback while the session is read. */
export function GuestButtons({ lang, t }: { lang: Locale; t: Dictionary }) {
  return (
    <div className="flex items-center gap-2">
      <Link
        href={`/${lang}/login`}
        className={cn(buttonVariants({ variant: "outline", size: "lg" }), base)}
      >
        <LogIn data-icon="inline-start" className="hidden sm:block" />
        {t.auth.login}
      </Link>
      <Link
        href={`/${lang}/register`}
        className={cn(buttonVariants({ size: "lg" }), base, "hidden sm:inline-flex")}
      >
        {t.auth.register}
      </Link>
    </div>
  );
}

/** Request-time part of the header: shows Account / Log out for signed-in users. */
export async function HeaderAuth({ lang, t }: { lang: Locale; t: Dictionary }) {
  const profile = await getCurrentProfile();
  if (!profile) return <GuestButtons lang={lang} t={t} />;
  const isAdmin = profile.role === "admin" && profile.status === "approved";
  const pending = isAdmin ? await pendingCount() : 0;

  return (
    <div className="flex items-center gap-2">
      {isAdmin ? (
        <Link
          href={`/${lang}/admin`}
          className={cn(buttonVariants({ variant: "outline", size: "lg" }), base, "relative")}
        >
          <ShieldCheck data-icon="inline-start" />
          <span className="hidden sm:inline">{t.admin.nav}</span>
          {pending > 0 ? (
            <span
              aria-label={`${pending}`}
              className="absolute -top-1.5 -right-1.5 grid min-w-5 place-items-center rounded-full bg-brass px-1 text-[10px] font-bold text-ink"
            >
              {pending}
            </span>
          ) : null}
        </Link>
      ) : null}
      <Link
        href={`/${lang}/account`}
        className={cn(buttonVariants({ variant: "outline", size: "lg" }), base)}
      >
        <UserRound data-icon="inline-start" />
        <span className="hidden sm:inline">{t.auth.account}</span>
      </Link>
      <form action={signOut}>
        <input type="hidden" name="lang" value={lang} />
        <button
          type="submit"
          className={cn(buttonVariants({ variant: "ghost", size: "lg" }), base)}
        >
          {t.auth.logout}
        </button>
      </form>
    </div>
  );
}
