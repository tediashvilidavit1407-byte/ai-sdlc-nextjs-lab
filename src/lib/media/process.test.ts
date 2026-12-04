// @vitest-environment node
import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { processImage, sniffImage } = await import("./process");

describe("site photo processing", () => {
  it("recognises JPEG, PNG and WebP by content, rejects others", () => {
    expect(sniffImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe1]))).toBe("jpeg");
    expect(sniffImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe("png");
    expect(sniffImage(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 "))).toBe("webp");
    expect(sniffImage(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(sniffImage(new TextEncoder().encode("\0\0\0 ftypheic"))).toBeNull();
  });

  it("resizes, applies orientation and strips EXIF / GPS metadata", async () => {
    // 4000x1000 JPEG with EXIF orientation 6 (rotate 90°) and GPS-like metadata.
    const input = await sharp({
      create: { width: 4000, height: 1000, channels: 3, background: "#556b2f" },
    })
      .jpeg()
      .withMetadata({
        orientation: 6,
        exif: { IFD0: { Make: "Samsung", Model: "S25" }, IFD3: { GPSLatitudeRef: "N" } },
      })
      .toBuffer();

    const out = await processImage(input);
    const meta = await sharp(out.webp).metadata();
    expect(meta.format).toBe("webp");
    // Rotated to portrait, long edge capped at 2400.
    expect([out.width, out.height]).toEqual([600, 2400]);
    expect(meta.exif).toBeUndefined();
    expect(meta.orientation).toBeUndefined();
    expect(out.blurDataUrl.startsWith("data:image/webp;base64,")).toBe(true);
    expect(out.blurDataUrl.length).toBeLessThan(1000);
  });
});
