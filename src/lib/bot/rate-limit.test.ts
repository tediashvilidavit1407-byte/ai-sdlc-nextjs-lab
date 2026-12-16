// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const rpc = vi.fn();
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc }) }));
const { allowBotMessage, allowClientError, allowCspReport, rateLimitKey } =
  await import("./rate-limit");

describe("bot rate limit", () => {
  beforeEach(() => {
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-test-key";
    rpc.mockReset();
  });
  afterEach(() => vi.restoreAllMocks());

  it("builds a 64-character hex key that does not contain the address", () => {
    const key = rateLimitKey("203.0.113.9", new Date("2026-12-16T10:00:00Z"));
    expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect(key).not.toContain("203");
  });

  it("is stable within a day and rotates the next day or for another address", () => {
    const a = rateLimitKey("203.0.113.9", new Date("2026-12-16T00:00:01Z"));
    expect(rateLimitKey("203.0.113.9", new Date("2026-12-16T23:59:59Z"))).toBe(a);
    expect(rateLimitKey("203.0.113.9", new Date("2026-12-17T00:00:01Z"))).not.toBe(a);
    expect(rateLimitKey("203.0.113.10", new Date("2026-12-16T10:00:00Z"))).not.toBe(a);
  });

  it("keeps the bot key unchanged and separates other scopes (still 64 hex characters)", () => {
    const now = new Date("2026-12-16T10:00:00Z");
    const bot = rateLimitKey("1.1.1.1", now);
    expect(rateLimitKey("1.1.1.1", now, "bot")).toBe(bot);
    const clientError = rateLimitKey("1.1.1.1", now, "client-error");
    const csp = rateLimitKey("1.1.1.1", now, "csp");
    for (const key of [clientError, csp]) expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect(new Set([bot, clientError, csp]).size).toBe(3);
  });

  it("limits browser error reports to 10 and CSP reports to 30 per 10 minutes", async () => {
    rpc.mockResolvedValue({ data: true, error: null });
    await allowClientError("1.1.1.1");
    await allowCspReport("1.1.1.1");
    expect(rpc.mock.calls[0][1]).toMatchObject({ p_limit: 10, p_window_seconds: 600 });
    expect(rpc.mock.calls[1][1]).toMatchObject({ p_limit: 30, p_window_seconds: 600 });
    expect(rpc.mock.calls[0][1].p_key).not.toBe(rpc.mock.calls[1][1].p_key);
  });

  it("depends on the service role key", () => {
    const now = new Date("2026-12-16T10:00:00Z");
    const a = rateLimitKey("1.1.1.1", now);
    process.env.SUPABASE_SERVICE_ROLE_KEY = "another-key";
    expect(rateLimitKey("1.1.1.1", now)).not.toBe(a);
  });

  it("calls bot_rate_hit with limit 20 per 600 seconds", async () => {
    rpc.mockResolvedValue({ data: true, error: null });
    expect(await allowBotMessage("1.1.1.1")).toBe(true);
    expect(rpc).toHaveBeenCalledWith("bot_rate_hit", {
      p_key: expect.stringMatching(/^[0-9a-f]{64}$/),
      p_limit: 20,
      p_window_seconds: 600,
    });
  });

  it("blocks when the function says the limit is exceeded", async () => {
    rpc.mockResolvedValue({ data: false, error: null });
    expect(await allowBotMessage("1.1.1.1")).toBe(false);
  });

  it("fails open and warns when the rpc errors (migration not applied)", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    rpc.mockResolvedValue({ data: null, error: { message: "function does not exist" } });
    expect(await allowBotMessage("1.1.1.1")).toBe(true);
    expect(warn).toHaveBeenCalled();
  });

  it("fails open when the client cannot be created", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    expect(await allowBotMessage("1.1.1.1")).toBe(true);
  });
});
