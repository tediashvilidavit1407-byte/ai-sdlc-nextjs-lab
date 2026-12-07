// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { mockSupabase } from "@/test/supabase-mock";

let db = mockSupabase(() => ({ data: [{ id: 1 }] }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => db.client }));
vi.mock("next/server", async (orig) => ({
  ...(await orig<typeof import("next/server")>()),
  connection: async () => {},
}));
const { GET } = await import("./route");

describe("/api/health (audit SEC-006)", () => {
  it("answers ok with a single public read", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok" });
    expect(db.calls.map((c) => c.table)).toEqual(["site_settings"]);
  });

  it("never exposes the error text", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    db = mockSupabase(() => ({ error: { message: "secret internal detail" } }));
    const res = await GET();
    expect(res.status).toBe(503);
    const body = await res.text();
    expect(body).toBe(JSON.stringify({ status: "degraded" }));
    expect(body).not.toContain("secret");
  });
});
