import "server-only";
import { after } from "next/server";
import { countOpenContacts } from "@/lib/admin/contact-queries";
import { countRecentErrors } from "@/lib/observability/queries";
import { runObservabilityCleanup } from "@/lib/observability/app-errors";

/**
 * Badge counts for the admin tabs, and the daily retention hook (ADR-0005): opening any admin
 * page schedules observability_cleanup(), which the database runs at most once per day.
 * Call only after requireAdmin().
 */
export async function getAdminNavCounts(): Promise<{ openContacts: number; recentErrors: number }> {
  try {
    after(() => runObservabilityCleanup());
  } catch {
    // Outside a request scope (for example in tests): skip the housekeeping.
  }
  const [openContacts, recentErrors] = await Promise.all([
    countOpenContacts(),
    countRecentErrors(),
  ]);
  return { openContacts, recentErrors };
}
