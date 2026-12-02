import "server-only";
import { redirect } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { createClient } from "@/lib/supabase/server";

export type SessionUser = { id: string; email: string | null };

/**
 * The signed-in user, verified on the server (second layer after the proxy).
 * getClaims() validates the JWT signature, unlike getSession() which only reads the cookie.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return { id: claims.sub, email: (claims.email as string | undefined) ?? null };
}

/** Redirects guests to the login page and brings them back to `nextPath` afterwards. */
export async function requireUser(lang: Locale, nextPath: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/${lang}/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}
