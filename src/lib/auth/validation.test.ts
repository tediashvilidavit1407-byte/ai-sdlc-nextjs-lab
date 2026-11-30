import { describe, expect, it } from "vitest";
import { safeNextPath, signUpSchema, toFieldErrors } from "./validation";

describe("auth validation", () => {
  it("accepts a valid registration", () => {
    const r = signUpSchema.safeParse({
      name: "Davit",
      email: " Test@Example.com ",
      password: "longpassword",
      confirm: "longpassword",
    });
    expect(r.success).toBe(true);
    expect(r.data?.email).toBe("test@example.com");
  });

  it("maps errors to one message key per field", () => {
    const r = signUpSchema.safeParse({ name: "", email: "x", password: "short", confirm: "nope" });
    expect(r.success).toBe(false);
    const errors = toFieldErrors(r.error!);
    expect(errors).toMatchObject({
      name: "errorName",
      email: "errorEmail",
      password: "errorPassword",
    });
  });

  it("flags mismatched passwords on the confirm field", () => {
    const r = signUpSchema.safeParse({
      name: "Davit",
      email: "a@b.co",
      password: "longpassword",
      confirm: "different1",
    });
    expect(toFieldErrors(r.error!)).toEqual({ confirm: "errorMatch" });
  });

  it("blocks open redirects", () => {
    expect(safeNextPath("/ka/account", "/ka")).toBe("/ka/account");
    expect(safeNextPath("//evil.com", "/ka")).toBe("/ka");
    expect(safeNextPath("https://evil.com", "/ka")).toBe("/ka");
    expect(safeNextPath("/\\evil.com", "/ka")).toBe("/ka");
    expect(safeNextPath(null, "/ka")).toBe("/ka");
  });
});
