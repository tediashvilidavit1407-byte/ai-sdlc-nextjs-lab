import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { supabasePublicKey, supabaseUrl } from "./env";

/**
 * Supabase client for Server Components, Server Actions and Route Handlers (user session via cookies).
 *
 * `await io()` first: with Partial Prefetching, cookies() resolves during the runtime prerender
 * of a prefetch, and the auth client then reads Date.now() while loading the session, which
 * Next.js rejects ("unstable value Date.now() while prerendering"). io() keeps every session
 * read out of prerenders; it resolves at once in real requests, Server Actions and Route Handlers.
 */
export async function createClient() {
  await io();
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabasePublicKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component: cookies are read-only there. Safe to ignore.
        }
      },
    },
  });
}
