// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { arg, mockSupabase } from "@/test/supabase-mock";

vi.mock("server-only", () => ({}));
let db = mockSupabase();
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => db.client }));
const { logBotEvent } = await import("./events");

describe("logBotEvent", () => {
  it("inserts only anonymous fields", async () => {
    db = mockSupabase();
    await logBotEvent({ locale: "ka", intent: "programs", route: "rule", latencyMs: 12.4 });
    expect(db.calls[0].table).toBe("bot_events");
    expect(arg(db.calls[0], "insert")).toEqual({
      locale: "ka",
      intent: "programs",
      route: "rule",
      latency_ms: 12,
    });
  });

  it("swallows database errors", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    db = mockSupabase(() => ({ error: { message: "relation does not exist" } }));
    await expect(
      logBotEvent({ locale: "en", intent: "unknown", route: "handoff", latencyMs: 1 }),
    ).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalled();
  });
});
