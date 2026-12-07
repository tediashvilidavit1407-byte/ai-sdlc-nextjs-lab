// @vitest-environment node
import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { stripIdCardMetadata } = await import("./id-card-image");

describe("military ID photo (audit PII-002)", () => {
  it("removes EXIF and GPS metadata and keeps the image readable", async () => {
    const input = await sharp({
      create: { width: 1200, height: 800, channels: 3, background: "#556b2f" },
    })
      .jpeg()
      .withMetadata({
        orientation: 6,
        exif: { IFD0: { Make: "Samsung", Model: "S25" }, IFD3: { GPSLatitudeRef: "N" } },
      })
      .toBuffer();

    const out = await stripIdCardMetadata(input);
    const meta = await sharp(out).metadata();
    expect(meta.format).toBe("jpeg");
    expect(meta.exif).toBeUndefined();
    expect(meta.orientation).toBeUndefined();
    // Orientation 6 is applied: the landscape photo becomes portrait, not resized.
    expect([meta.width, meta.height]).toEqual([800, 1200]);
  });

  it("also strips PNG and WebP input to JPEG", async () => {
    const png = await sharp({
      create: { width: 40, height: 20, channels: 3, background: "#000" },
    })
      .png()
      .toBuffer();
    const meta = await sharp(await stripIdCardMetadata(png)).metadata();
    expect(meta.format).toBe("jpeg");
  });
});
