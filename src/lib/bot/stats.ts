import "server-only";
import { createClient } from "@/lib/supabase/server";
import { summarizeBotEvents, type BotEventRow, type BotStats } from "./stats-summary";

const WINDOW_DAYS = 30;
const MAX_ROWS = 5000;

/** Bot statistics of the last 30 days. Call only after requireAdmin(); RLS is the real gate. */
export async function getBotStats(): Promise<BotStats> {
  const since = new Date(Date.now() - WINDOW_DAYS * 24 * 3600 * 1000).toISOString();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bot_events")
    .select("locale, intent, route")
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(MAX_ROWS);
  if (error) throw new Error(`Failed to load bot statistics: ${error.message}`);
  return summarizeBotEvents((data ?? []) as BotEventRow[]);
}
