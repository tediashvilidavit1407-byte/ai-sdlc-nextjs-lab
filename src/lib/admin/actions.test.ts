// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { arg, form, mockSupabase, type Call } from "@/test/supabase-mock";

const ADMIN = "11111111-1111-4111-8111-111111111111";
const USER = "22222222-2222-4222-8222-222222222222";

let db = mockSupabase();
let profile: { id: string; role: string; status: string } | null = null;

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => db.client }));
vi.mock("@/lib/auth/profile", () => ({ getCurrentProfile: async () => profile }));
const { reviewAccount, setIdConsent } = await import("./actions");

/** Target account as returned by the consent check, plus a successful update. */
function target(role: string, consentAt: string | null, idCardPath: string | null = "u/id.jpg") {
  return (call: Call) => {
    const sel = arg(call, "select");
    if (call.table === "profiles" && typeof sel === "string" && sel.includes("id_consent_at")) {
      const military = { id_card_path: idCardPath, id_consent_at: consentAt };
      return { data: { role, military_profiles: military } };
    }
    if (call.table === "profiles") return { data: { full_name: "Target" } };
    if (call.table === "military_profiles") return { data: { user_id: USER } };
    return { data: null };
  };
}

const idle = { status: "idle" as const };

describe("admin review (audit SEC-003/004, ID consent, TEST-001)", () => {
  beforeEach(() => {
    profile = { id: ADMIN, role: "admin", status: "approved" };
    db = mockSupabase(target("general", null));
  });

  it("refuses anyone who is not an approved admin", async () => {
    profile = { id: USER, role: "military", status: "approved" };
    const res = await reviewAccount(idle, form({ userId: USER, action: "approve", lang: "en" }));
    expect(res).toEqual({ status: "error", message: "error" });
    expect(db.calls).toHaveLength(0);
  });

  it("does not let an admin change their own account", async () => {
    const res = await reviewAccount(idle, form({ userId: ADMIN, action: "suspend", lang: "en" }));
    expect(res.message).toBe("selfLock");
  });

  it("blocks approving a military account until the ID consent is recorded", async () => {
    db = mockSupabase(target("military", null));
    const res = await reviewAccount(idle, form({ userId: USER, action: "approve", lang: "en" }));
    expect(res).toEqual({ status: "error", message: "consentRequired" });
    expect(db.calls.some((c) => arg(c, "update"))).toBe(false);
  });

  it("approves a military account without an ID photo, no consent needed", async () => {
    db = mockSupabase(target("military", null, null));
    const res = await reviewAccount(idle, form({ userId: USER, action: "approve", lang: "en" }));
    expect(res).toEqual({ status: "done" });
    const update = db.calls.find((c) => arg(c, "update"));
    expect(arg(update, "update")).toMatchObject({ status: "approved" });
  });

  it("still blocks a military account without a military profile (SEC-004)", async () => {
    db = mockSupabase((call) =>
      call.table === "profiles" ? { data: { role: "military", military_profiles: null } } : {},
    );
    const res = await reviewAccount(idle, form({ userId: USER, action: "approve", lang: "en" }));
    expect(res.status).toBe("error");
    expect(db.calls.some((c) => arg(c, "update"))).toBe(false);
  });

  it("approves a military account once consent is recorded, and logs it", async () => {
    db = mockSupabase(target("military", "2026-12-07T17:00:00Z"));
    const res = await reviewAccount(idle, form({ userId: USER, action: "approve", lang: "en" }));
    expect(res).toEqual({ status: "done" });
    const update = db.calls.find((c) => arg(c, "update"));
    expect(arg(update, "update")).toMatchObject({ status: "approved", reviewed_by: ADMIN });
    const log = db.calls.find((c) => c.table === "audit_log");
    expect(arg(log, "insert")).toMatchObject({
      actor_id: ADMIN,
      target_user_id: USER,
      action: "approve",
    });
  });

  it("logs when the audit trail cannot be written (SEC-009)", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const ok = target("general", null);
    db = mockSupabase((call) =>
      call.table === "audit_log" ? { error: { message: "denied" } } : ok(call),
    );
    const res = await reviewAccount(idle, form({ userId: USER, action: "suspend", lang: "en" }));
    expect(res).toEqual({ status: "done" });
    expect(log).toHaveBeenCalledWith(expect.stringContaining("audit log failed"));
    log.mockRestore();
  });

  it("never updates admin accounts from the panel", async () => {
    await reviewAccount(idle, form({ userId: USER, action: "suspend", lang: "en" }));
    const update = db.calls.find((c) => arg(c, "update"));
    expect(update?.ops).toContainEqual(["neq", ["role", "admin"]]);
  });
});

describe("military ID consent (admin only)", () => {
  beforeEach(() => {
    profile = { id: ADMIN, role: "admin", status: "approved" };
    db = mockSupabase(target("military", null));
  });

  it("records who and when, and writes the audit log", async () => {
    const res = await setIdConsent(idle, form({ userId: USER, consent: "record", lang: "ka" }));
    expect(res).toEqual({ status: "done" });
    const row = arg(db.calls[0], "update") as Record<string, unknown>;
    expect(row.id_consent_by).toBe(ADMIN);
    expect(typeof row.id_consent_at).toBe("string");
    expect(arg(db.calls[1], "insert")).toMatchObject({ action: "id_consent_recorded" });
  });

  it("withdraws consent by clearing both fields", async () => {
    await setIdConsent(idle, form({ userId: USER, consent: "withdraw", lang: "ka" }));
    expect(arg(db.calls[0], "update")).toEqual({ id_consent_at: null, id_consent_by: null });
    expect(arg(db.calls[1], "insert")).toMatchObject({ action: "id_consent_withdrawn" });
  });

  it("refuses non-admins and malformed input", async () => {
    profile = null;
    expect((await setIdConsent(idle, form({ userId: USER, consent: "record" }))).status).toBe(
      "error",
    );
    profile = { id: ADMIN, role: "admin", status: "approved" };
    expect(
      (await setIdConsent(idle, form({ userId: "not-a-uuid", consent: "record" }))).status,
    ).toBe("error");
    expect(db.calls).toHaveLength(0);
  });
});
