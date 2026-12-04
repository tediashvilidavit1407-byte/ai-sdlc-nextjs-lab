import { describe, expect, it } from "vitest";
import { checkIdCard, ID_CARD_MAX_BYTES } from "./id-card";

const file = (bytes: number[], type = "image/jpeg", size?: number) => {
  const data = new Uint8Array(size ?? bytes.length);
  data.set(bytes);
  return new File([data], "id.bin", { type });
};

describe("military ID card photo check", () => {
  it("accepts real JPEG, PNG and WebP files", async () => {
    expect((await checkIdCard(file([0xff, 0xd8, 0xff, 0xe0]))).ok).toBe(true);
    expect(await checkIdCard(file([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toMatchObject(
      { ok: true, ext: "png" },
    );
    const webp = [..."RIFF"]
      .map((c) => c.charCodeAt(0))
      .concat(
        [0, 0, 0, 0],
        [..."WEBP"].map((c) => c.charCodeAt(0)),
      );
    expect(await checkIdCard(file(webp, "image/webp"))).toMatchObject({ ok: true, ext: "webp" });
  });

  it("rejects files that only claim to be images", async () => {
    expect((await checkIdCard(file([0x25, 0x50, 0x44, 0x46], "image/jpeg"))).ok).toBe(false); // a PDF
    expect((await checkIdCard(file([0x3c, 0x73, 0x76, 0x67], "image/png"))).ok).toBe(false); // SVG text
  });

  it("rejects empty, missing and oversized files", async () => {
    expect((await checkIdCard(null)).ok).toBe(false);
    expect((await checkIdCard("text")).ok).toBe(false);
    expect((await checkIdCard(file([], "image/jpeg", 0))).ok).toBe(false);
    expect(
      (await checkIdCard(file([0xff, 0xd8, 0xff], "image/jpeg", ID_CARD_MAX_BYTES + 1))).ok,
    ).toBe(false);
  });
});
