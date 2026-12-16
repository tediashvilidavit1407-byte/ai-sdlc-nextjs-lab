// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (fn: () => unknown) => void fn(),
}));
const allow = vi.fn();
vi.mock("@/lib/bot/rate-limit", () => ({ allowCspReport: (ip: string) => allow(ip) }));
const logCsp = vi.fn();
vi.mock("@/lib/observability/app-errors", () => ({
  logCspViolation: (v: unknown) => logCsp(v),
}));
const { POST } = await import("./route");

const post = (body: string) =>
  POST(new Request("http://localhost/api/csp-report", { method: "POST", body }));

describe("POST /api/csp-report", () => {
  beforeEach(() => {
    allow.mockReset().mockResolvedValue(true);
    logCsp.mockReset();
  });
  afterEach(() => vi.restoreAllMocks());

  const legacy = JSON.stringify({
    "csp-report": {
      "violated-directive": "script-src",
      "blocked-uri": "https://evil.example/x.js?token=secret",
      "document-uri": "https://site.example/en?email=a@b.c",
    },
  });

  it("logs a stripped summary of a legacy report and returns 204", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const res = await post(legacy);
    expect(res.status).toBe(204);
    expect(warn).toHaveBeenCalledWith("[csp] violation", {
      directive: "script-src",
      blocked: "https://evil.example/x.js",
      page: "https://site.example/en",
    });
  });

  it("persists a summary (directive, blocked host source, page) without queries", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await post(legacy);
    expect(logCsp).toHaveBeenCalledTimes(1);
    const arg = logCsp.mock.calls[0][0];
    expect(arg).toEqual({
      directive: "script-src",
      blocked: "https://evil.example/x.js",
      page: "https://site.example/en",
    });
    expect(JSON.stringify(arg)).not.toMatch(/token|secret|email|a@b/);
  });

  it("handles the Reporting API format and caps the number of reports", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const reports = Array.from({ length: 25 }, (_, i) => ({
      type: "csp-violation",
      body: {
        effectiveDirective: "img-src",
        blockedURL: `https://h${i}.example/a.png`,
        documentURL: "https://site.example/ka",
      },
    }));
    await post(JSON.stringify(reports));
    await vi.waitFor(() => expect(logCsp).toHaveBeenCalledTimes(10));
  });

  it("does not persist when rate limited, but still answers 204", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    allow.mockResolvedValue(false);
    expect((await post(legacy)).status).toBe(204);
    expect(logCsp).not.toHaveBeenCalled();
  });

  it("ignores malformed bodies", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const res = await post("not json");
    expect(res.status).toBe(204);
    expect(warn).not.toHaveBeenCalled();
    expect(logCsp).not.toHaveBeenCalled();
  });
});
