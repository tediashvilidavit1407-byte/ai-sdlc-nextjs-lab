import { describe, expect, it } from "vitest";
import { contactFieldErrors, contactSchema } from "./validation";

describe("contact validation", () => {
  it("accepts a complete request and normalises optional fields", () => {
    const r = contactSchema.safeParse({
      name: " Davit ",
      organization: "",
      email: "Unit@Example.org",
      message: "We need a two-day workshop.",
      program: "",
    });
    expect(r.success).toBe(true);
    expect(r.data).toMatchObject({
      name: "Davit",
      organization: null,
      email: "unit@example.org",
      program: null,
    });
  });

  it("reports one message per invalid field", () => {
    const r = contactSchema.safeParse({
      name: "",
      organization: "",
      email: "nope",
      message: "short",
      program: "",
    });
    expect(contactFieldErrors(r.error!)).toEqual({
      name: "errorName",
      email: "errorEmail",
      message: "errorMessage",
    });
  });

  it("rejects a program value that is not a slug", () => {
    const r = contactSchema.safeParse({
      name: "Davit",
      organization: "",
      email: "a@b.co",
      message: "Long enough message",
      program: "<script>",
    });
    expect(r.success).toBe(false);
  });
});
