import { describe, expect, it } from "vitest";
import { CHAT_LIMITS } from "./config";
import { chatRequestSchema } from "./schema";

const user = (content: string) => ({ role: "user" as const, content });
const assistant = (content: string) => ({ role: "assistant" as const, content });

describe("chatRequestSchema", () => {
  it("accepts a short conversation that ends with the visitor", () => {
    const r = chatRequestSchema.safeParse({
      locale: "ka",
      messages: [user("გამარჯობა"), assistant("გამარჯობა!"), user("რა პროგრამები გაქვთ?")],
    });
    expect(r.success).toBe(true);
  });

  it("rejects a conversation that ends with the assistant", () => {
    expect(
      chatRequestSchema.safeParse({ locale: "en", messages: [user("hi"), assistant("hello")] })
        .success,
    ).toBe(false);
  });

  it("enforces the length, count and total caps", () => {
    const long = "a".repeat(CHAT_LIMITS.maxUserChars + 1);
    expect(chatRequestSchema.safeParse({ locale: "en", messages: [user(long)] }).success).toBe(
      false,
    );
    const many = Array.from({ length: CHAT_LIMITS.maxMessages + 1 }, (_, i) =>
      i % 2 ? assistant("ok") : user("q"),
    );
    expect(chatRequestSchema.safeParse({ locale: "en", messages: many }).success).toBe(false);
    const big = Array.from({ length: 11 }, (_, i) =>
      i % 2 ? assistant("b".repeat(2000)) : user("q"),
    );
    expect(chatRequestSchema.safeParse({ locale: "en", messages: big }).success).toBe(false);
  });

  it("rejects unknown locales, roles and empty messages", () => {
    expect(chatRequestSchema.safeParse({ locale: "de", messages: [user("hi")] }).success).toBe(
      false,
    );
    expect(
      chatRequestSchema.safeParse({ locale: "en", messages: [{ role: "system", content: "x" }] })
        .success,
    ).toBe(false);
    expect(chatRequestSchema.safeParse({ locale: "en", messages: [user("   ")] }).success).toBe(
      false,
    );
  });
});
