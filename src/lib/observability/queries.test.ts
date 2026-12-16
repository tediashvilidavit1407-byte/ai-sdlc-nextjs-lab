// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { mockSupabase } from "@/test/supabase-mock";

vi.mock("server-only", () => ({}));
let db = mockSupabase();
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => db.client }));
const { countRecentErrors, getHealthData } = await import("./queries");

const now = new Date("2026-12-16T12:30:00Z");

describe("getHealthData", () => {
  it("maps rows from all three tables", async () => {
    db = mockSupabase((call) => {
      if (call.table === "app_errors")
        return {
          data: [
            {
              day: "2026-12-16",
              kind: "client",
              route: "/ka",
              name: "TypeError",
              digest: "1",
              message: "m",
              count: 3,
              last_seen: "2026-12-16T10:00:00Z",
            },
          ],
        };
      if (call.table === "csp_violations")
        return {
          data: [
            {
              directive: "img-src",
              blocked_host: "x.example",
              page_path: "/ka",
              count: 2,
              last_seen: "2026-12-16T09:00:00Z",
            },
          ],
        };
      return { data: [{ created_at: "2026-12-16T12:10:00Z", intent: "programs", route: "rule" }] };
    });
    const data = await getHealthData(now);
    expect(data.logAvailable).toBe(true);
    expect(data.errors[0]).toMatchObject({
      kind: "client",
      route: "/ka",
      count: 3,
      lastSeen: "2026-12-16T10:00:00Z",
    });
    expect(data.csp[0]).toMatchObject({ blockedHost: "x.example", count: 2 });
    expect(data.bot?.total).toBe(1);
    expect(data.botTruncated).toBe(false);
  });

  it("falls back to 'not available yet' when the new tables are missing, and still shows the bot", async () => {
    db = mockSupabase((call) =>
      call.table === "bot_events"
        ? { data: [{ created_at: "2026-12-16T12:10:00Z", intent: "programs", route: "rule" }] }
        : { error: { message: 'relation "public.app_errors" does not exist', code: "42P01" } },
    );
    const data = await getHealthData(now);
    expect(data.logAvailable).toBe(false);
    expect(data.errors).toEqual([]);
    expect(data.csp).toEqual([]);
    expect(data.bot?.total).toBe(1);
  });

  it("does not throw when everything fails", async () => {
    db = mockSupabase(() => ({ error: { message: "boom" } }));
    const data = await getHealthData(now);
    expect(data).toMatchObject({ logAvailable: false, bot: null, errors: [], csp: [] });
  });
});

describe("countRecentErrors", () => {
  it("counts rows of the last 24 hours and returns 0 when the table is missing", async () => {
    db = mockSupabase(() => ({ count: 4 }));
    expect(await countRecentErrors(now)).toBe(4);
    db = mockSupabase(() => ({ error: { message: "does not exist" } }));
    expect(await countRecentErrors(now)).toBe(0);
  });
});
