import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabasePublicKey, supabaseUrl } from "./env";

/** Paths that require a signed-in user: account, admin and every module page. */
export const PROTECTED_PATH =
  /^\/(ka|en|ru)\/(account(\/|$)|admin(\/|$)|programs\/[^/]+\/modules\/)/;

function loginRedirect(request: NextRequest) {
  const lang = request.nextUrl.pathname.split("/")[1] || "ka";
  const url = request.nextUrl.clone();
  url.pathname = `/${lang}/login`;
  url.search = `?next=${encodeURIComponent(request.nextUrl.pathname)}`;
  return NextResponse.redirect(url);
}

/**
 * Refreshes the Supabase session cookie and gates protected paths (first of three layers:
 * proxy → server-side session check → database RLS).
 */
export async function updateSession(request: NextRequest) {
  const isProtected = PROTECTED_PATH.test(request.nextUrl.pathname);
  const hasSessionCookie = request.cookies.getAll().some((c) => c.name.startsWith("sb-"));

  // Guests have no Supabase session cookie: skip the auth round-trip (faster public pages).
  if (!hasSessionCookie) {
    return isProtected ? loginRedirect(request) : NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl, supabasePublicKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // Do not put code between client creation and getClaims(): it validates and refreshes the session.
  const { data } = await supabase.auth.getClaims();

  if (isProtected && !data?.claims) return loginRedirect(request);
  return response;
}
