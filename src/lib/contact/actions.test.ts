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
      category: "program_inquiry",
      priority: "high",
      detected_lang: "en",
    });
    expect(db.calls).toHaveLength(1);
  });

  it("stores triage for a partnership message in Georgian", async () => {
    await submitContact(
      { status: "idle" },
      form({ ...valid, program: "", lang: "en", message: "გვაინტერესებს თანამშრომლობა თქვენთან." }),
    );
    expect(arg(db.calls[0], "insert")).toMatchObject({
      category: "partnership",
      priority: "high",
      detected_lang: "ka",
    });
  });

  it.each([
    [
      "Postgres",
      { code: "42703", message: 'column "category" of relation "contact_requests" does not exist' },
    ],
    [
      "PostgREST",
      {
        code: "PGRST204",
        message: "Could not find the 'category' column of 'contact_requests' in the schema cache",
      },
    ],
  ])("retries once without the triage fields when the column is unknown (%s)", async (_n, err) => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    let n = 0;
    db = mockSupabase(() => (n++ === 0 ? { error: err } : { error: null }));
    const res = await submitContact({ status: "idle" }, form(valid));
    expect(res).toEqual({ status: "success" });
    expect(db.calls).toHaveLength(2);
    expect(arg(db.calls[0], "insert")).toHaveProperty("category");
    const retry = arg(db.calls[1], "insert") as Record<string, unknown>;
    expect(retry).not.toHaveProperty("category");
    expect(retry).not.toHaveProperty("priority");
    expect(retry).not.toHaveProperty("detected_lang");
    expect(retry.full_name).toBe("Test Person");
  });

  it("does not retry on other errors", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    db = mockSupabase(() => ({ error: { code: "23505", message: "duplicate" } }));
    const res = await submitContact({ status: "idle" }, form(valid));
    expect(res.status).toBe("error");
    expect(db.calls).toHaveLength(1);
  });

  it("reports an error when the retry fails too", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    db = mockSupabase(() => ({ error: { code: "42703", message: "column does not exist" } }));
    const res = await submitContact({ status: "idle" }, form(valid));
    expect(res.message).toBe("errorGeneric");
    expect(db.calls).toHaveLength(2);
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
