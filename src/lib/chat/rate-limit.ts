/**
 * Best-effort fixed-window limit per IP inside ONE server instance. Serverless instances do
 * not share memory, so this only stops bursts that hit a warm instance; the Vercel WAF
 * rate-limit rule on /api/chat (set in the Vercel dashboard) is the real limit.
 */
export function createRateLimiter(limit: number, windowMs: number, maxKeys = 5_000) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return function allow(key: string, now = Date.now()): boolean {
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      if (hits.size >= maxKeys) {
        for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
        if (hits.size >= maxKeys) hits.clear();
      }
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }
    entry.count += 1;
    return entry.count <= limit;
  };
}

/** Client IP as Vercel reports it; null when unknown (local development). */
export function clientIp(headers: Headers): string | null {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || null;
}
