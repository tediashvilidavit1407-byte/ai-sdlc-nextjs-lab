import "server-only";
import { createHash, createHmac } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export const BOT_RATE_LIMIT = 20;
export const BOT_RATE_WINDOW_SECONDS = 600;

/**
 * Anonymous rate-limit key: HMAC-SHA256 (hex, 64 chars) of the client address and the current UTC
 * date. The HMAC key is derived from the service role key, so no new secret is needed; the date
 * makes the key rotate daily. The address itself is never stored.
 */
export function rateLimitKey(ip: string, now: Date = new Date(), scope = "bot"): string {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) throw new Error("Missing environment variable: SUPABASE_SERVICE_ROLE_KEY");
  const secret = createHash("sha256").update(`bot-rate:${serviceRoleKey}`).digest();
  return (
    createHmac("sha256", secret)
      // The bot keeps its original input; other endpoints add a scope so their counters are separate.
      .update(`${scope === "bot" ? "" : `${scope}|`}${ip}|${now.toISOString().slice(0, 10)}`)
      .digest("hex")
  );
}

/**
 * Counts one hit for this client in a named scope. Returns false only when the limit is exceeded.
 * Fails open (returns true) when the counter is unavailable, for example before the migration
 * has been applied, so the caller keeps working.
 */
export async function allowHit(
  scope: string,
  ip: string,
  limit: number,
  windowSeconds: number,
): Promise<boolean> {
  try {
    const { data, error } = await createAdminClient().rpc("bot_rate_hit", {
      p_key: rateLimitKey(ip, new Date(), scope),
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });
    if (error) {
      console.warn(`[rate-limit] unavailable (${error.message}); allowing the request.`);
      return true;
    }
    return data !== false;
  } catch (e) {
    console.warn(
      `[rate-limit] failed (${e instanceof Error ? e.message : "error"}); allowing the request.`,
    );
    return true;
  }
}

/** Counts one bot message for this client (20 per 10 minutes). */
export const allowBotMessage = (ip: string) =>
  allowHit("bot", ip, BOT_RATE_LIMIT, BOT_RATE_WINDOW_SECONDS);

/** Browser error reports: 10 per 10 minutes per client. */
export const allowClientError = (ip: string) => allowHit("client-error", ip, 10, 600);

/** CSP violation reports: 30 per 10 minutes per client. */
export const allowCspReport = (ip: string) => allowHit("csp", ip, 30, 600);
