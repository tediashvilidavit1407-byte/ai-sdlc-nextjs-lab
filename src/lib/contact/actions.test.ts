// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { arg, form, mockSupabase } from "@/test/supabase-mock";

let db = mockSupabase();
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => db.client }));
const { submitContact } = await import("./actions");

const valid = {
  name: "Test Person",
  organization: "",
  email: "Person@Example.com",
  message: "I would like to know more about the program.",
  program: "mission-command",
  lang: "en",
};

describe("contact form (audit SEC-002, TEST-001)", () => {
  beforeEach(() => {
    db = mockSupabase();
  });

  it("silently accepts bots that fill the honeypot and stores nothing", async () => {
    const res = await submitContact({ status: "idle" }, form({ ...valid, website: "spam" }));
    expect(res).toEqual({ status: "success" });
    expect(db.calls).toHaveLength(0);
  });

  it("rejects invalid input without touching the database", async () => {
    const res = await submitContact({ status: "idle" }, form({ ...valid, email: "nope" }));
    expect(res.status).toBe("error");
    expect(res.fieldErrors?.email).toBe("errorEmail");
    expect(db.calls).toHaveLength(0);
  });

  it("stores a valid request through the server client with normalised fields", async () => {
    const res = await submitContact({ status: "idle" }, form(valid));
    expect(res).toEqual({ status: "success" });
    expect(db.calls[0]?.table).toBe("contact_requests");
    expect(arg(db.calls[0], "insert")).toEqual({
      full_name: "Test Person",
      organization: null,
      email: "person@example.com",
      message: valid.message,
      program_slug: "mission-command",
      locale: "en",
    });
  });

  it("returns a generic error and keeps the values when the insert fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    db = mockSupabase(() => ({ error: { message: "boom" } }));
    const res = await submitContact({ status: "idle" }, form(valid));
    expect(res.status).toBe("error");
    expect(res.message).toBe("errorGeneric");
    expect(res.values?.name).toBe("Test Person");
  });
});
