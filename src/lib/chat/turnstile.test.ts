// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { verifyTurnstile } = await import("./turnstile");

const reply = (body: unknown, ok = true) =>
  vi.fn(async () => ({ ok, json: async () => body }) as unknown as Response);

describe("verifyTurnstile", () => {
  it("accepts a token Cloudflare confirms and sends secret, token and IP", async () => {
    const fetchImpl = reply({ success: true });
    expect(await verifyTurnstile("tok", "sec", "1.2.3.4", fetchImpl)).toBe(true);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    const body = init.body as URLSearchParams;
    expect(body.get("secret")).toBe("sec");
    expect(body.get("response")).toBe("tok");
    expect(body.get("remoteip")).toBe("1.2.3.4");
  });

  it("fails closed", async () => {
    expect(await verifyTurnstile(undefined, "sec", null, reply({ success: true }))).toBe(false);
    expect(await verifyTurnstile("tok", "sec", null, reply({ success: false }))).toBe(false);
    expect(await verifyTurnstile("tok", "sec", null, reply({}, false))).toBe(false);
    const broken = vi.fn(async () => {
      throw new Error("network");
    });
    expect(await verifyTurnstile("tok", "sec", null, broken)).toBe(false);
  });
});
