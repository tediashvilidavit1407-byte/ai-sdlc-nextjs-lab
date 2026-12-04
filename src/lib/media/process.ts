import "server-only";
import sharp from "sharp";

export const MEDIA_MAX_BYTES = 20 * 1024 * 1024;
const MAX_EDGE = 2400;

export type ProcessedImage = {
  webp: Buffer;
  width: number;
  height: number;
  blurDataUrl: string;
};

/** JPEG, PNG or WebP by magic bytes (the file name and browser MIME type are not trusted). */
export function sniffImage(bytes: Uint8Array): "jpeg" | "png" | "webp" | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47)
    return "png";
  const ascii = (a: number, b: number) => String.fromCharCode(...bytes.slice(a, b));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  return null;
}

/**
 * Phone photo → web photo: honours EXIF orientation, then drops ALL metadata
 * (GPS location, device, time), caps the long edge at 2400 px and encodes WebP.
 * Also returns a tiny blurred preview shown while the real image loads.
 */
export async function processImage(input: Uint8Array): Promise<ProcessedImage> {
  const base = sharp(input, { failOn: "error" }).rotate();
  const { data, info } = await base
    .clone()
    .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80, effort: 5 })
    .toBuffer({ resolveWithObject: true });
  const blur = await base
    .clone()
    .resize(16, 16, { fit: "inside" })
    .webp({ quality: 40 })
    .toBuffer();
  return {
    webp: data,
    width: info.width,
    height: info.height,
    blurDataUrl: `data:image/webp;base64,${blur.toString("base64")}`,
  };
}
