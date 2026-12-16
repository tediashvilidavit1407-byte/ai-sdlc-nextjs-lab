/**
 * Pure aggregation for the admin Health tab: hourly bot volume over the last 48 hours, hand-off
 * rate, flagged (injection) messages and rate-limit hits. Rate-limit hits are the bot_events rows
 * with intent "rate_limited" (recorded by /api/bot, at most one per second per server instance,
 * so the number is approximate). No message text exists anywhere in these rows.
 */
export type BotHealthRow = { created_at: string; intent: string; route: string };

export type HourBucket = {
  /** Start of the UTC hour, ISO 8601. */
  hour: string;
  total: number;
  handoff: number;
  injection: number;
  rateLimited: number;
};

export type BotHealth = {
  hours: HourBucket[];
  total: number;
  handoff: number;
  /** Share of messages handed off to the contact form (0..1), rate-limited hits excluded. */
  handoffRate: number;
  injection: number;
  rateLimited: number;
};

export const HEALTH_HOURS = 48;
const HOUR_MS = 3600_000;

export function summarizeBotHealth(rows: BotHealthRow[], now: Date = new Date()): BotHealth {
  const currentHour = Math.floor(now.getTime() / HOUR_MS) * HOUR_MS;
  const first = currentHour - (HEALTH_HOURS - 1) * HOUR_MS;
  const hours: HourBucket[] = Array.from({ length: HEALTH_HOURS }, (_, i) => ({
    hour: new Date(first + i * HOUR_MS).toISOString(),
    total: 0,
    handoff: 0,
    injection: 0,
    rateLimited: 0,
  }));

  let total = 0;
  let handoff = 0;
  let injection = 0;
  let rateLimited = 0;
  for (const row of rows) {
    const at = Date.parse(row.created_at);
    if (Number.isNaN(at) || at < first || at >= currentHour + HOUR_MS) continue;
    const bucket = hours[Math.floor((at - first) / HOUR_MS)];
    if (row.intent === "rate_limited") {
      bucket.rateLimited += 1;
      rateLimited += 1;
      continue; // a refused request is not an answered message
    }
    bucket.total += 1;
    total += 1;
    if (row.route === "handoff") {
      bucket.handoff += 1;
      handoff += 1;
    }
    if (row.intent === "injection") {
      bucket.injection += 1;
      injection += 1;
    }
  }
  return {
    hours,
    total,
    handoff,
    handoffRate: total === 0 ? 0 : handoff / total,
    injection,
    rateLimited,
  };
}
