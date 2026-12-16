// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockSupabase } from "@/test/supabase-mock";

vi.mock("server-only", () => ({}));
let db = mockSupabase();
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => db.client }));
const { listContactRequests, countOpenContacts } = await import("./contact-queries");

const base = {
  id: "1",
  full_name: "Nino",
  organization: null,
  email: "n@example.com",
  message: "I would like to cooperate with you.",
  program_slug: null,
  locale: "en",
  created_at: "2026-12-16T10:00:00Z",
  handled_at: null,
};

describe("contact queries", () => {
  beforeEach(() => {
    db = mockSupabase();
  });

  it("uses stored triage when present", async () => {
    db = mockSupabase(() => ({
      data: [{ ...base, category: "media", priority: "normal", detected_lang: "ru" }],
    }));
    const [row] = await listContactRequests("all");
    expect(row).toMatchObject({ category: "media", priority: "normal", detectedLang: "ru" });
  });

  it("computes triage on the fly for old rows (null columns)", async () => {
    db = mockSupabase(() => ({
      data: [{ ...base, category: null, priority: null, detected_lang: null }],
    }));
    const [row] = await listContactRequests("all");
    expect(row).toMatchObject({ category: "partnership", priority: "high", detectedLang: "en" });
  });

  it("falls back to the old select when the triage columns do not exist", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    let n = 0;
    db = mockSupabase(() =>
      n++ === 0
        ? { error: { code: "42703", message: "column contact_requests.category does not exist" } }
        : { data: [base] },
    );
    const items = await listContactRequests("open");
    expect(db.calls).toHaveLength(2);
    expect(String(db.calls[0]?.ops[0]?.[1][0])).toContain("detected_lang");
    expect(String(db.calls[1]?.ops[0]?.[1][0])).not.toContain("detected_lang");
    expect(items[0]?.category).toBe("partnership");
  });

  it("throws on other errors", async () => {
    db = mockSupabase(() => ({ error: { code: "XX000", message: "boom" } }));
    await expect(listContactRequests("all")).rejects.toThrow("boom");
  });

  it("filters by category after triage is resolved", async () => {
    db = mockSupabase(() => ({
      data: [base, { ...base, id: "2", message: "What does the course cover?" }],
    }));
    const items = await listContactRequests("all", "program_inquiry");
    expect(items.map((i) => i.id)).toEqual(["2"]);
  });

  it("counts unhandled requests with a head count query", async () => {
    db = mockSupabase(() => ({ count: 4 }) as never);
    expect(await countOpenContacts()).toBe(4);
    expect(db.calls[0]?.ops).toContainEqual(["select", ["id", { count: "exact", head: true }]]);
    expect(db.calls[0]?.ops).toContainEqual(["is", ["handled_at", null]]);
  });

  it("returns 0 when the count fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    db = mockSupabase(() => ({ error: { message: "nope" } }));
    expect(await countOpenContacts()).toBe(0);
  });
});
