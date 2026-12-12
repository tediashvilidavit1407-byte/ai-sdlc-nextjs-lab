import { describe, expect, it } from "vitest";
import { chatEnabled, freeTierAllowed, providerOrder, turnstileRequired } from "./config";

describe("chat config", () => {
  it("uses Gemini first and keeps Claude off until its key is set", () => {
    expect(providerOrder({})).toEqual([]);
    expect(providerOrder({ GOOGLE_GENERATIVE_AI_API_KEY: "x" })).toEqual(["gemini"]);
    expect(providerOrder({ GOOGLE_GENERATIVE_AI_API_KEY: "x", ANTHROPIC_API_KEY: "y" })).toEqual([
      "gemini",
      "anthropic",
    ]);
  });

  it("lets CHAT_PROVIDER put Claude first or switch the chat off", () => {
    const both = { GOOGLE_GENERATIVE_AI_API_KEY: "x", ANTHROPIC_API_KEY: "y" };
    expect(providerOrder({ ...both, CHAT_PROVIDER: "anthropic" })).toEqual(["anthropic", "gemini"]);
    expect(providerOrder({ ...both, CHAT_PROVIDER: " OFF " })).toEqual([]);
  });

  it("requires Turnstile keys on Vercel before showing the chat", () => {
    const key = { GOOGLE_GENERATIVE_AI_API_KEY: "x" };
    expect(turnstileRequired({})).toBe(false);
    expect(chatEnabled(key)).toBe(true);
    expect(chatEnabled({ ...key, VERCEL: "1" })).toBe(false);
    expect(chatEnabled({ ...key, VERCEL: "1", NEXT_PUBLIC_TURNSTILE_SITE_KEY: "s" })).toBe(false);
    expect(
      chatEnabled({
        ...key,
        VERCEL: "1",
        NEXT_PUBLIC_TURNSTILE_SITE_KEY: "s",
        TURNSTILE_SECRET_KEY: "t",
      }),
    ).toBe(true);
    expect(chatEnabled({ VERCEL: "1", NEXT_PUBLIC_TURNSTILE_SITE_KEY: "s" })).toBe(false);
  });

  it("does not offer the free tier in the EEA, Switzerland or the UK", () => {
    expect(freeTierAllowed("GE")).toBe(true);
    expect(freeTierAllowed("US")).toBe(true);
    expect(freeTierAllowed(null)).toBe(true);
    for (const c of ["DE", "fr", "NO", "CH", "GB", "IS"]) expect(freeTierAllowed(c)).toBe(false);
  });
});
