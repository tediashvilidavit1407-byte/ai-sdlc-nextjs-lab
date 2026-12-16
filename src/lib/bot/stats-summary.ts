export type BotEventRow = { locale: string; intent: string; route: string };
export type BotStats = {
  total: number;
  byRoute: { key: string; count: number; share: number }[];
  byIntent: { key: string; count: number; share: number }[];
  byLocale: { key: string; count: number; share: number }[];
};

function tally(rows: BotEventRow[], field: keyof BotEventRow, order?: string[]) {
  const counts = new Map<string, number>();
  for (const r of rows) counts.set(r[field], (counts.get(r[field]) ?? 0) + 1);
  const total = rows.length;
  const entries = [...counts].map(([key, count]) => ({ key, count, share: count / total }));
  entries.sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
  if (order) {
    // Fixed order for known keys (so empty ones still show), unknown keys after.
    return [
      ...order.map((key) => entries.find((e) => e.key === key) ?? { key, count: 0, share: 0 }),
      ...entries.filter((e) => !order.includes(e.key)),
    ];
  }
  return entries;
}

/** Pure aggregation of anonymous bot events (shares are fractions 0..1). */
export function summarizeBotEvents(rows: BotEventRow[]): BotStats {
  if (rows.length === 0) return { total: 0, byRoute: [], byIntent: [], byLocale: [] };
  return {
    total: rows.length,
    byRoute: tally(rows, "route", ["rule", "llm", "handoff"]),
    byIntent: tally(rows, "intent"),
    byLocale: tally(rows, "locale"),
  };
}
