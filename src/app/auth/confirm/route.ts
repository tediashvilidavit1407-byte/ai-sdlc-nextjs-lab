import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale } from "@/i18n/config";
import { safeNextPath } from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/server";

/**
 * Handles links from auth emails (signup confirmation and password recovery).
 * Supports both the PKCE `code` flow and the `token_hash` + `type` flow.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"), `/${defaultLocale}/account`);
  const lang = next.split("/")[1] || defaultLocale;
  const supabase = await createClient();

  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error("missing token") };

  if (error) {
    // A failed recovery link goes back to "forgot password"; a failed signup link to login.
    const target = next.endsWith("/reset-password")
      ? `/${lang}/forgot-password?error=expired`
      : `/${lang}/login?error=confirm`;
    return NextResponse.redirect(new URL(target, origin));
  }
  return NextResponse.redirect(new URL(next, origin));
}
