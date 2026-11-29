import { createBrowserClient } from "@supabase/ssr";
import { supabasePublicKey, supabaseUrl } from "./env";

/** Supabase client for Client Components (runs in the browser). */
export function createClient() {
  return createBrowserClient(supabaseUrl, supabasePublicKey);
}
