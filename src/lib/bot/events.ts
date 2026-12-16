import "server-only";
import type { Locale } from "@/i18n/config";
import { createAdminClient } from "@/lib/supabase/admin";

export type BotEvent = {
  locale: Locale;
  intent: string;
  route: "rule" | "llm" | "handoff";
  latencyMs: number;
};

/**
 * Anonymous statistics only (ADR-0004): locale, intent id, route and latency. Never the text, never
 * the address. Call it inside `after()` so it cannot delay the answer; failures are swallowed.
 */
export async function logBotEvent(event: BotEvent): Promise<void> {
  try {
    const { error } = await createAdminClient()
      .from("bot_events")
      .insert({
        locale: event.locale,
        intent: event.intent,
        route: event.route,
        latency_ms: Math.max(0, Math.round(event.latencyMs)),
      });
    if (error) console.warn(`[bot] could not record statistics: ${error.message}`);
  } catch (e) {
    console.warn(`[bot] could not record statistics: ${e instanceof Error ? e.message : "error"}`);
  }
}
