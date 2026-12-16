// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (fn: () => unknown) => void fn(),
}));
const allow = vi.fn();
vi.mock("@/lib/bot/rate-limit", () => ({ allowClientError: (ip: string) => allow(ip) }));
const logError = vi.fn();
vi.mock("@/lib/observability/app-errors", () => ({ logAppError: (e: unknown) => logError(e) }));
const { POST } = await import("./route");

const post = (body: unknown, headers: Record<string, string> = {}) =>
  POST(
    new Request("http://localhost/api/client-error", {
      method: "POST",
      headers: { "content-type": "application/json", host: "localhost", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

const valid = {
  name: "TypeError",
  digest: "123",
  route: "/ka/programs",
  message: "x is undefined",
};

describe("POST /api/client-error", () => {
  beforeEach(() => {
    allow.mockReset().mockResolvedValue(true);
    logError.mockReset();
  });

  it("returns 403 for a foreign Origin and accepts the same origin", async () => {
    expect((await post(valid, { origin: "https://evil.example" })).status).toBe(403);
    expect((await post(valid, { origin: "http://localhost" })).status).toBe(204);
    expect(logError).toHaveBeenCalledTimes(1);
  });

  it("returns 413 for bodies over 2 KB", async () => {
    expect((await post({ ...valid, message: "x".repeat(3000) })).status).toBe(413);
    expect((await post(valid, { "content-length": "5000" })).status).toBe(413);
    expect(logError).not.toHaveBeenCalled();
  });

  it("returns 400 for invalid bodies", async () => {
    for (const body of [
      "not json",
      {},
      { route: "" },
      { route: 5 },
      { ...valid, name: "n".repeat(200) },
    ]) {
      expect((await post(body)).status, JSON.stringify(body)).toBe(400);
    }
    expect(allow).not.toHaveBeenCalled();
    expect(logError).not.toHaveBeenCalled();
  });

  it("returns 429 when rate limited and does not log", async () => {
    allow.mockResolvedValue(false);
    expect((await post(valid)).status).toBe(429);
    expect(logError).not.toHaveBeenCalled();
  });

  it("returns 204 and records a client error", async () => {
    const res = await post(valid, { "x-forwarded-for": "9.9.9.9, 10.0.0.1" });
    expect(res.status).toBe(204);
    expect(allow).toHaveBeenCalledWith("9.9.9.9");
    expect(logError).toHaveBeenCalledWith({
      kind: "client",
      route: "/ka/programs",
      name: "TypeError",
      digest: "123",
      message: "x is undefined",
    });
  });

  it("does not echo or store the client address", async () => {
    await post(valid, { "x-forwarded-for": "9.9.9.9" });
    expect(JSON.stringify(logError.mock.calls)).not.toContain("9.9.9.9");
  });
});
