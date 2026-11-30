import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabasePublicKey, supabaseUrl } from "./env";

/** Cookie-less client for public content, so pages that use it stay statically renderable. */
export function publicClient() {
  return createClient(supabaseUrl, supabasePublicKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
