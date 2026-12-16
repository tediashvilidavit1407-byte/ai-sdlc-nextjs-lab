// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/app/[lang]/dictionaries/en";

vi.mock("server-only", () => ({}));
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (fn: () => unknown) => void fn(),
}));
vi.mock("@/app/[lang]/dictionaries", () => ({
  getDictionary: async () => en,
}));
const allow = vi.fn();
vi.mock("@/lib/bot/rate-limit", () => ({ allowBotMessage: (ip: string) => allow(ip) }));
const log = vi.fn();
vi.mock("@/lib/bot/events", () => ({ logBotEvent: (e: unknown) => log(e) }));
vi.mock("@/lib/bot/content", () => ({
  loadBotContent: async () => ({
    programs: [{ slug: "mission-command", title: "Mission Command", shortInfo: "Short." }],
    trainers: [],
    principles: [{ slug: "mutual-trust", title: "Mutual trust" }],
    faqs: [],
  }),
}));
const { POST } = await import("./route");

const SECRET = "my-very-private-question-xyz";
const post = (body: unknown, headers: Record<string, string> = {}) =>
  POST(
    new Request("http://localhost/api/bot", {
      method: "POST",
      headers: { "content-type": "application/json", host: "localhost", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

describe("POST /api/bot", () => {
  beforeEach(() => {
    allow.mockReset().mockResolvedValue(true);
    log.mockReset();
  });
  afterEach(() => vi.restoreAllMocks());

  it("returns 400 for invalid bodies", async () => {
    for (const body of [
      "not json",
      {},
      { locale: "de", message: "hi" },
      { locale: "en" },
      { locale: "en", message: "   " },
      { locale: "en", message: "x".repeat(301) },
      { locale: "en", message: "hi", intent: "programs" },
      { locale: "en", intent: "pricing" },
    ]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(allow).not.toHaveBeenCalled();
  });

  it("returns 413 for bodies over 2 KB", async () => {
    const res = await post({ locale: "en", message: "x".repeat(3000) });
    expect(res.status).toBe(413);
  });

  it("returns 403 for a foreign Origin and accepts the same origin", async () => {
    expect(
      (await post({ locale: "en", intent: "programs" }, { origin: "https://evil.example" })).status,
    ).toBe(403);
    expect(
      (await post({ locale: "en", intent: "programs" }, { origin: "http://localhost" })).status,
    ).toBe(200);
  });

  it("returns 429 with a localized text when rate limited", async () => {
    allow.mockResolvedValue(false);
    const res = await post({ locale: "en", message: "hello" });
    expect(res.status).toBe(429);
    expect(await res.json()).toMatchObject({ text: en.bot.rateLimited, route: "handoff" });
    expect(log).not.toHaveBeenCalled();
  });

  it("uses the first x-forwarded-for entry, then x-real-ip, then unknown", async () => {
    await post({ locale: "en", intent: "programs" }, { "x-forwarded-for": "9.9.9.9, 10.0.0.1" });
    await post({ locale: "en", intent: "programs" }, { "x-real-ip": "8.8.8.8" });
    await post({ locale: "en", intent: "programs" });
    expect(allow.mock.calls.map((c) => c[0])).toEqual(["9.9.9.9", "8.8.8.8", "unknown"]);
  });

  it("answers with text, links, quickReplies and route, uncached", async () => {
    const res = await post({ locale: "en", message: "tell me about mission command" });
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = await res.json();
    expect(Object.keys(body).sort()).toEqual(["links", "quickReplies", "route", "text"]);
    expect(body.route).toBe("rule");
    expect(body.links[0].href).toBe("/en/programs/mission-command");
    expect(body.quickReplies).toHaveLength(6);
  });

  it("supports quick-reply intents and hands off unknown questions", async () => {
    expect(
      (await (await post({ locale: "en", intent: "programs" })).json()).links.length,
    ).toBeGreaterThan(0);
    const unknown = await (await post({ locale: "en", message: "weather today" })).json();
    expect(unknown.route).toBe("handoff");
  });

  it("records only anonymous statistics and never the message text", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => {}),
    );
    await post({ locale: "ru", message: `${SECRET} price` });
    expect(log).toHaveBeenCalledTimes(1);
    const event = log.mock.calls[0][0];
    expect(event).toEqual({
      locale: "ru",
      intent: "pricing",
      route: "handoff",
      latencyMs: expect.any(Number),
    });
    expect(JSON.stringify(log.mock.calls)).not.toContain(SECRET);
    for (const spy of spies) expect(JSON.stringify(spy.mock.calls)).not.toContain(SECRET);
  });
});
