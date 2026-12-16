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
export function rateLimitKey(ip: string, now: Date = new Date()): string {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) throw new Error("Missing environment variable: SUPABASE_SERVICE_ROLE_KEY");
  const secret = createHash("sha256").update(`bot-rate:${serviceRoleKey}`).digest();
  return createHmac("sha256", secret)
    .update(`${ip}|${now.toISOString().slice(0, 10)}`)
    .digest("hex");
}

/**
 * Counts one message for this client. Returns false only when the limit is exceeded.
 * Fails open (returns true) when the counter is unavailable, for example before the migration
 * has been applied, so the bot keeps working.
 */
export async function allowBotMessage(ip: string): Promise<boolean> {
  try {
    const { data, error } = await createAdminClient().rpc("bot_rate_hit", {
      p_key: rateLimitKey(ip),
      p_limit: BOT_RATE_LIMIT,
      p_window_seconds: BOT_RATE_WINDOW_SECONDS,
    });
    if (error) {
      console.warn(`[bot] rate limit unavailable (${error.message}); allowing the request.`);
      return true;
    }
    return data !== false;
  } catch (e) {
    console.warn(
      `[bot] rate limit failed (${e instanceof Error ? e.message : "error"}); allowing the request.`,
    );
    return true;
  }
}
