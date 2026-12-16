import "server-only";
import { createClient } from "@/lib/supabase/server";
import { summarizeBotHealth, type BotHealth, type BotHealthRow } from "./health-summary";

/**
 * Data for the admin Health tab. Call only after requireAdmin(); RLS (public.is_admin()) is the
 * real gate. Every query degrades instead of throwing: before the observability migration is
 * applied the tables do not exist, and the page then shows a friendly "not available yet" state.
 */
export type AppErrorRow = {
  day: string;
  kind: "server" | "client";
  route: string;
  name: string;
  digest: string;
  message: string;
  count: number;
  lastSeen: string;
};
export type CspRow = {
  directive: string;
  blockedHost: string;
  pagePath: string;
  count: number;
  lastSeen: string;
};
export type HealthData = {
  /** False when the error and CSP tables cannot be read (migration not applied yet). */
  logAvailable: boolean;
  errors: AppErrorRow[];
  csp: CspRow[];
  bot: BotHealth | null;
  /** The bot query hit the row limit, so the oldest hours may be incomplete. */
  botTruncated: boolean;
};

const DAY = 24 * 3600 * 1000;
const ROW_LIMIT = 200;
/** Supabase returns at most 1000 rows per request by default. */
const BOT_ROW_LIMIT = 1000;

type ErrorDbRow = {
  day: string;
  kind: string;
  route: string;
  name: string;
  digest: string;
  message: string;
  count: number;
  last_seen: string;
};
type CspDbRow = {
  directive: string;
  blocked_host: string;
  page_path: string;
  count: number;
  last_seen: string;
};

export async function getHealthData(now: Date = new Date()): Promise<HealthData> {
  const result: HealthData = {
    logAvailable: false,
    errors: [],
    csp: [],
    bot: null,
    botTruncated: false,
  };
  let supabase: Awaited<ReturnType<typeof createClient>>;
  try {
    supabase = await createClient();
  } catch (e) {
    console.error(`[health] client failed: ${e instanceof Error ? e.name : "error"}`);
    return result;
  }
  const since30 = new Date(now.getTime() - 30 * DAY).toISOString();
  const since48h = new Date(now.getTime() - 48 * 3600 * 1000).toISOString();

  const [errors, csp, bot] = await Promise.all([
    Promise.resolve(
      supabase
        .from("app_errors")
        .select("day, kind, route, name, digest, message, count, last_seen")
        .gte("last_seen", since30)
        .order("last_seen", { ascending: false })
        .limit(ROW_LIMIT),
    ).catch((e: unknown) => ({ data: null, error: { message: String(e) } })),
    Promise.resolve(
      supabase
        .from("csp_violations")
        .select("directive, blocked_host, page_path, count, last_seen")
        .gte("last_seen", since30)
        .order("last_seen", { ascending: false })
        .limit(ROW_LIMIT),
    ).catch((e: unknown) => ({ data: null, error: { message: String(e) } })),
    Promise.resolve(
      supabase
        .from("bot_events")
        .select("created_at, intent, route")
        .gte("created_at", since48h)
        .order("created_at", { ascending: false })
        .limit(BOT_ROW_LIMIT),
    ).catch((e: unknown) => ({ data: null, error: { message: String(e) } })),
  ]);

  if (!errors.error && !csp.error) {
    result.logAvailable = true;
    result.errors = ((errors.data ?? []) as ErrorDbRow[]).map((r) => ({
      day: r.day,
      kind: r.kind === "client" ? "client" : "server",
      route: r.route,
      name: r.name,
      digest: r.digest,
      message: r.message,
      count: r.count,
      lastSeen: r.last_seen,
    }));
    result.csp = ((csp.data ?? []) as CspDbRow[]).map((r) => ({
      directive: r.directive,
      blockedHost: r.blocked_host,
      pagePath: r.page_path,
      count: r.count,
      lastSeen: r.last_seen,
    }));
  }
  if (!bot.error) {
    const rows = (bot.data ?? []) as BotHealthRow[];
    result.bot = summarizeBotHealth(rows, now);
    result.botTruncated = rows.length >= BOT_ROW_LIMIT;
  }
  return result;
}

/** Distinct errors seen in the last 24 hours, for the nav badge. 0 when the table is missing. */
export async function countRecentErrors(now: Date = new Date()): Promise<number> {
  try {
    const supabase = await createClient();
    const since = new Date(now.getTime() - DAY).toISOString();
    const { count, error } = await supabase
      .from("app_errors")
      .select("id", { count: "exact", head: true })
      .gte("last_seen", since);
    if (error) return 0;
    return count ?? 0;
  } catch {
    return 0;
  }
}
