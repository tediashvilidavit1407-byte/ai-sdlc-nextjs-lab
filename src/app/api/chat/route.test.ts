// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Attempt } from "@/lib/chat/providers/types";

const state = vi.hoisted(() => ({
  attempts: [] as Attempt[],
  turnstile: true,
  lastInput: null as null | { system: string; messages: unknown[] },
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/site/settings", () => ({
  getSiteSettings: async () => ({ brandName: "Brand" }),
}));
vi.mock("@/lib/chat/knowledge", () => ({ loadKnowledge: async () => "PUBLIC_KNOWLEDGE" }));
vi.mock("@/lib/chat/turnstile", () => ({ verifyTurnstile: async () => state.turnstile }));
vi.mock("@/lib/chat/providers", () => ({
  buildAttempts: (_order: unknown, input: { system: string; messages: unknown[] }) => {
    state.lastInput = input;
    return state.attempts;
  },
}));

const ask = (q: string) => ({ locale: "en", messages: [{ role: "user", content: q }] });

async function post(body: unknown, headers: Record<string, string> = {}, ip = "9.9.9.9") {
  const { POST } = await import("./route");
  const raw = typeof body === "string" ? body : JSON.stringify(body);
  return POST(
    new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": ip, ...headers },
      body: raw,
    }),
  );
}

const answer = (...pieces: string[]): Attempt => ({
  label: "test",
  async *run() {
    for (const p of pieces) yield p;
  },
});

describe("POST /api/chat", () => {
  beforeEach(() => {
    vi.resetModules();
    state.attempts = [answer("Hello ", "there")];
    state.turnstile = true;
    state.lastInput = null;
    vi.stubEnv("GOOGLE_GENERATIVE_AI_API_KEY", "test-key");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubEnv("CHAT_PROVIDER", "");
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("streams the answer as plain text and is never cached", async () => {
    const res = await post(ask("What programs do you run?"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/plain");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.text()).toBe("Hello there");
    expect(state.lastInput?.system).toContain("PUBLIC_KNOWLEDGE");
  });

  it("is unavailable without a provider key", async () => {
    vi.stubEnv("GOOGLE_GENERATIVE_AI_API_KEY", "");
    const res = await post(ask("hi"));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "unavailable" });
  });

  it("does not use the free tier for visitors in the EEA, Switzerland or the UK", async () => {
    const res = await post(ask("hi"), { "x-vercel-ip-country": "DE" });
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "region" });
  });

  it("rejects invalid and oversized bodies", async () => {
    expect((await post("not json")).status).toBe(400);
    expect((await post({ locale: "en", messages: [] })).status).toBe(400);
    expect((await post({ ...ask("x"), pad: "y".repeat(40_000) })).status).toBe(413);
  });

  it("requires a valid Turnstile token when a secret is set", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
    state.turnstile = false;
    const res = await post(ask("hi"));
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "bot_check" });
  });

  it("refuses to run on Vercel without the Turnstile secret", async () => {
    vi.stubEnv("VERCEL", "1");
    expect((await post(ask("hi"))).status).toBe(503);
  });

  it("limits bursts from one address", async () => {
    const { POST } = await import("./route");
    const send = () =>
      POST(
        new Request("http://localhost/api/chat", {
          method: "POST",
          headers: { "x-forwarded-for": "7.7.7.7" },
          body: JSON.stringify(ask("hi")),
        }),
      );
    const codes: number[] = [];
    for (let i = 0; i < 9; i++) codes.push((await send()).status);
    expect(codes.slice(0, 8).every((c) => c === 200)).toBe(true);
    expect(codes[8]).toBe(429);
  });

  it("answers 503 when every provider fails and never logs the visitor's text", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    state.attempts = [
      {
        label: "broken",
        async *run() {
          throw Object.assign(new Error("quota"), { status: 429 });
        },
      },
    ];
    const res = await post(ask("MY_PRIVATE_QUESTION"));
    expect(res.status).toBe(503);
    const logged = JSON.stringify([...error.mock.calls, ...warn.mock.calls]);
    expect(logged).not.toContain("MY_PRIVATE_QUESTION");
    expect(logged).toContain("429");
  });
});
