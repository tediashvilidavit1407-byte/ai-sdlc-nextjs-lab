// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { mockSupabase } from "@/test/supabase-mock";

vi.mock("server-only", () => ({}));
const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc }) }));

let db = mockSupabase(() => ({ data: [{ id: 1 }] }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => db.client }));
vi.mock("next/server", async (orig) => ({
  ...(await orig<typeof import("next/server")>()),
  connection: async () => {},
  after: (fn: () => unknown) => void fn(),
}));
const { GET } = await import("./route");

describe("/api/health (audit SEC-006)", () => {
  it("answers ok with a single public read", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok" });
    expect(db.calls.map((c) => c.table)).toEqual(["site_settings"]);
  });

  it("nudges the daily retention cleanup after answering, and ignores its failure", async () => {
    rpc.mockReset().mockRejectedValue(new Error("migration not applied"));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { resetObservabilityState } = await import("@/lib/observability/app-errors");
    resetObservabilityState();
    db = mockSupabase(() => ({ data: [{ id: 1 }] }));
    const res = await GET();
    expect(res.status).toBe(200);
    await vi.waitFor(() => expect(rpc).toHaveBeenCalledWith("observability_cleanup", {}));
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
