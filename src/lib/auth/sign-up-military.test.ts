// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { arg, form, mockSupabase } from "@/test/supabase-mock";

const USER = "22222222-2222-4222-8222-222222222222";

let db = mockSupabase();
const upload = vi.fn();
const remove = vi.fn();
const deleteUser = vi.fn();
const authSignUp = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("./registration", () => ({ REGISTRATION_OPEN: true }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { signUp: authSignUp } }),
}));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: db.client.from,
    storage: { from: () => ({ upload, remove }) },
    auth: { admin: { deleteUser } },
  }),
}));
const { signUp } = await import("./actions");

function military(idCard?: File | string) {
  const fd = form({
    lang: "en",
    accountType: "military",
    name: "Test Person",
    email: "test@example.com",
    password: "a-long-password-123",
    confirm: "a-long-password-123",
    rank: "Sergeant",
    unit: "Unit 1",
    position: "Medic",
  });
  if (idCard !== undefined) fd.set("idCard", idCard);
  return fd;
}

const inserted = () =>
  arg(
    db.calls.find((c) => c.table === "military_profiles"),
    "insert",
  );

describe("military sign-up, optional ID photo", () => {
  beforeEach(() => {
    db = mockSupabase();
    upload.mockReset().mockResolvedValue({ error: null });
    remove.mockReset().mockResolvedValue({ error: null });
    deleteUser.mockReset();
    authSignUp.mockReset().mockResolvedValue({
      data: { user: { id: USER, identities: [{}] }, session: null },
      error: null,
    });
  });

  it.each([
    ["no field", undefined],
    ["an empty string", ""],
    ["an empty file", new File([], "", { type: "application/octet-stream" })],
  ])("succeeds with %s and stores the profile without a photo", async (_name, idCard) => {
    const res = await signUp({ status: "idle" }, military(idCard));
    expect(res).toEqual({ status: "received" });
    expect(inserted()).toMatchObject({
      user_id: USER,
      rank: "Sergeant",
      unit: "Unit 1",
      position: "Medic",
      id_card_path: null,
    });
    expect(upload).not.toHaveBeenCalled();
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it("still refuses a non-empty file that is not an image", async () => {
    const res = await signUp({ status: "idle" }, military(new File(["%PDF"], "id.jpg")));
    expect(res).toMatchObject({ status: "error", fieldErrors: { idCard: "errorIdCard" } });
    expect(authSignUp).not.toHaveBeenCalled();
  });

  it("deletes the account when the profile cannot be saved, with no file to remove", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    db = mockSupabase(() => ({ error: { message: "denied" } }));
    const res = await signUp({ status: "idle" }, military());
    expect(res).toMatchObject({ status: "error", message: "errorGeneric" });
    expect(deleteUser).toHaveBeenCalledWith(USER);
    expect(remove).not.toHaveBeenCalled();
    log.mockRestore();
  });
});
