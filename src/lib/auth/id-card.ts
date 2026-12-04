/** Validation of the military ID card photo (spec 007). Checks real file bytes, not only the MIME type. */
export const ID_CARD_MAX_BYTES = 5 * 1024 * 1024;

const signatures: {
  ext: "jpg" | "png" | "webp";
  mime: string;
  test: (b: Uint8Array) => boolean;
}[] = [
  { ext: "jpg", mime: "image/jpeg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    ext: "png",
    mime: "image/png",
    test: (b) => [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v),
  },
  {
    ext: "webp",
    mime: "image/webp",
    test: (b) =>
      String.fromCharCode(...b.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...b.slice(8, 12)) === "WEBP",
  },
];

export type IdCardCheck =
  { ok: true; ext: "jpg" | "png" | "webp"; mime: string; bytes: Uint8Array } | { ok: false };

export async function checkIdCard(value: FormDataEntryValue | null): Promise<IdCardCheck> {
  if (!value || typeof value === "string") return { ok: false };
  if (value.size === 0 || value.size > ID_CARD_MAX_BYTES) return { ok: false };
  const bytes = new Uint8Array(await value.arrayBuffer());
  const match = signatures.find((s) => s.test(bytes));
  return match ? { ok: true, ext: match.ext, mime: match.mime, bytes } : { ok: false };
}
