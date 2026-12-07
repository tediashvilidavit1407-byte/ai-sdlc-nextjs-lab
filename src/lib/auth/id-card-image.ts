import "server-only";
import sharp from "sharp";

/**
 * Audit PII-002: the stored military ID photo keeps no metadata (GPS location, device,
 * capture time). Applies EXIF orientation, then re-encodes as JPEG; sharp drops all
 * metadata unless it is asked to keep it. The image itself is not resized, so the
 * admin can still read the card.
 */
export async function stripIdCardMetadata(input: Uint8Array): Promise<Uint8Array> {
  const out = await sharp(input, { failOn: "error" }).rotate().jpeg({ quality: 90 }).toBuffer();
  return new Uint8Array(out);
}
