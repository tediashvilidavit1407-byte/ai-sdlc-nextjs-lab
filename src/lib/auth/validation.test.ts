import { describe, expect, it } from "vitest";
import {
  isStrongPassword,
  resetSchema,
  safeNextPath,
  signUpSchema,
  toFieldErrors,
} from "./validation";

describe("auth validation", () => {
  it("accepts a valid registration", () => {
    const r = signUpSchema.safeParse({
      name: "Davit",
      email: " Test@Example.com ",
      password: "mission-ready-2026",
      confirm: "mission-ready-2026",
    });
    expect(r.success).toBe(true);
    expect(r.data?.email).toBe("test@example.com");
  });

  it("maps errors to one message key per field", () => {
    const r = signUpSchema.safeParse({ name: "", email: "x", password: "short", confirm: "nope" });
    expect(r.success).toBe(false);
    expect(toFieldErrors(r.error!)).toMatchObject({
      name: "errorName",
      email: "errorEmail",
      password: "errorPassword",
    });
  });

  it("flags mismatched passwords on the confirm field", () => {
    const r = signUpSchema.safeParse({
      name: "Davit",
      email: "a@b.co",
      password: "mission-ready-2026",
      confirm: "different-pass-1",
    });
    expect(toFieldErrors(r.error!)).toEqual({ confirm: "errorMatch" });
  });

  it("rejects weak passwords with a dedicated message", () => {
    const r = signUpSchema.safeParse({
      name: "Davit",
      email: "davit@example.com",
      password: "password123",
      confirm: "password123",
    });
    expect(toFieldErrors(r.error!)).toEqual({ password: "errorWeak" });
  });

  it("applies the password policy (length, bcrypt bytes, common, email name)", () => {
    expect(isStrongPassword("short")).toBe(false);
    expect(isStrongPassword("aaaaaaaaaaaa")).toBe(false);
    expect(isStrongPassword("qwertyuiop")).toBe(false);
    expect(isStrongPassword("davit-secret-1", "davit@example.com")).toBe(false);
    expect(isStrongPassword("მისიის-განზრახვა")).toBe(true);
    expect(isStrongPassword("ა".repeat(30))).toBe(false); // repeated + over 72 bytes
    expect(isStrongPassword("brass compass olive")).toBe(true);
  });

  it("validates the reset form", () => {
    expect(
      resetSchema.safeParse({ password: "brass compass olive", confirm: "brass compass olive" })
        .success,
    ).toBe(true);
    expect(resetSchema.safeParse({ password: "brass compass olive", confirm: "x" }).success).toBe(
      false,
    );
  });

  it("blocks open redirects", () => {
    expect(safeNextPath("/ka/account", "/ka")).toBe("/ka/account");
    expect(safeNextPath("//evil.com", "/ka")).toBe("/ka");
    expect(safeNextPath("https://evil.com", "/ka")).toBe("/ka");
    expect(safeNextPath("/\\evil.com", "/ka")).toBe("/ka");
    expect(safeNextPath(null, "/ka")).toBe("/ka");
  });
});
