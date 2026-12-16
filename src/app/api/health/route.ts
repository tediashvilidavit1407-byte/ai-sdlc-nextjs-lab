import { after, connection, NextResponse } from "next/server";
import { runObservabilityCleanup } from "@/lib/observability/app-errors";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /api/health: uptime probe (audit SEC-006). One light public read with the
 * publishable key, no service role. Publicly it says only ok / degraded; details go to the log.
 * After the answer it also nudges the daily retention cleanup (ADR-0005; the database runs it at
 * most once a day), so old error and bot rows are removed even when no admin opens a page.
 */
export async function GET() {
  // Always run at request time; never prerender a health answer at build.
  await connection();
  let healthy = false;
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("site_settings").select("id").limit(1);
    if (error) console.error(`[health] database check failed: ${error.message}`);
    healthy = !error;
  } catch (e) {
    console.error(`[health] database check threw: ${e instanceof Error ? e.message : e}`);
  }
  try {
    after(() => runObservabilityCleanup());
  } catch {
    // Not in a request scope: skip the housekeeping.
  }
  return NextResponse.json(
    { status: healthy ? "ok" : "degraded" },
    { status: healthy ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
