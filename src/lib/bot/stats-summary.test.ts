import { describe, expect, it } from "vitest";
import { summarizeBotEvents } from "./stats-summary";

describe("summarizeBotEvents", () => {
  it("returns an empty summary without rows", () => {
    expect(summarizeBotEvents([])).toEqual({ total: 0, byRoute: [], byIntent: [], byLocale: [] });
  });

  it("counts by route (fixed order), intent and locale with shares", () => {
    const s = summarizeBotEvents([
      { locale: "en", intent: "programs", route: "rule" },
      { locale: "en", intent: "programs", route: "rule" },
      { locale: "ka", intent: "pricing", route: "handoff" },
      { locale: "ru", intent: "unknown", route: "handoff" },
    ]);
    expect(s.total).toBe(4);
    expect(s.byRoute).toEqual([
      { key: "rule", count: 2, share: 0.5 },
      { key: "llm", count: 0, share: 0 },
      { key: "handoff", count: 2, share: 0.5 },
    ]);
    expect(s.byIntent[0]).toEqual({ key: "programs", count: 2, share: 0.5 });
    expect(s.byLocale.map((l) => l.key)).toEqual(["en", "ka", "ru"]);
  });
});
