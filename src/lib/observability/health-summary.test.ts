import { describe, expect, it } from "vitest";
import { summarizeBotHealth } from "./health-summary";

const now = new Date("2026-12-16T12:30:00Z");
const row = (created_at: string, intent: string, route = "rule") => ({ created_at, intent, route });

describe("summarizeBotHealth", () => {
  it("returns 48 empty hourly buckets ending with the current hour", () => {
    const s = summarizeBotHealth([], now);
    expect(s.hours).toHaveLength(48);
    expect(s.hours[47].hour).toBe("2026-12-16T12:00:00.000Z");
    expect(s.hours[0].hour).toBe("2026-12-14T13:00:00.000Z");
    expect(s).toMatchObject({ total: 0, handoff: 0, handoffRate: 0, injection: 0, rateLimited: 0 });
  });

  it("counts volume, hand-offs, injections and rate-limit hits per hour", () => {
    const s = summarizeBotHealth(
      [
        row("2026-12-16T12:10:00Z", "programs"),
        row("2026-12-16T12:20:00Z", "unknown", "handoff"),
        row("2026-12-16T11:59:00Z", "injection", "handoff"),
        row("2026-12-16T11:01:00Z", "rate_limited", "handoff"),
        row("2026-12-16T11:02:00Z", "rate_limited", "handoff"),
        row("2026-12-10T11:02:00Z", "programs"), // outside the window
        row("garbage", "programs"),
      ],
      now,
    );
    expect(s.total).toBe(3);
    expect(s.handoff).toBe(2);
    expect(s.handoffRate).toBeCloseTo(2 / 3);
    expect(s.injection).toBe(1);
    expect(s.rateLimited).toBe(2);
    expect(s.hours[47]).toMatchObject({ total: 2, handoff: 1, injection: 0 });
    expect(s.hours[46]).toMatchObject({ total: 1, handoff: 1, injection: 1, rateLimited: 2 });
  });
});
