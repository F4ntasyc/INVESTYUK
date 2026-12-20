import { describe, expect, it } from "vitest";
import { formatList, formatNumber, formatRupiah } from "@/lib/format";
import { detectImageExtension } from "@/lib/image-magic";
import { rateLimit, resetRateLimit } from "@/lib/rate-limit";
import { toSectorColor } from "@/lib/sector-colors";

describe("shared utilities", () => {
  it("enforces and resets rate limits", () => {
    const key = "vitest:rl-sample";
    resetRateLimit(key);
    expect(rateLimit(key, 2, 60_000).ok).toBe(true);
    expect(rateLimit(key, 2, 60_000).ok).toBe(true);
    const blocked = rateLimit(key, 2, 60_000);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
    resetRateLimit(key);
    expect(rateLimit(key, 2, 60_000).ok).toBe(true);
  });

  it("detects valid image magic bytes and rejects non-images", () => {
    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
    const pdf = new TextEncoder().encode("%PDF-1.7 fake document");
    const html = new TextEncoder().encode("<script>alert(1)</script>");

    expect(detectImageExtension(jpg)).toBe("jpg");
    expect(detectImageExtension(png)).toBe("png");
    expect(detectImageExtension(webp)).toBe("webp");
    expect(detectImageExtension(pdf)).toBeNull();
    expect(detectImageExtension(html)).toBeNull();
    expect(detectImageExtension(new Uint8Array([]))).toBeNull();
    expect(detectImageExtension(new Uint8Array([0xff, 0xd8]))).toBeNull();
  });

  it("formats currency, numbers, and lists in ID and EN", () => {
    expect(formatRupiah(BigInt(500_000_000), "id")).toContain("500.000.000");
    expect(formatRupiah(BigInt(500_000_000), "en")).toContain("500,000,000");
    expect(formatNumber(12345, "id")).toBe("12.345");
    expect(formatNumber(12345, "en")).toBe("12,345");
    expect(formatList(["sektor", "lokasi", "modal"], "id")).toBe("sektor, lokasi, dan modal");
    expect(formatList(["sector", "location", "budget"], "en")).toBe("sector, location, and budget");
  });

  it("maps valid sector colors and falls back to blue", () => {
    for (const c of ["green", "purple", "blue", "orange", "pink", "teal", "indigo"] as const) {
      expect(toSectorColor(c)).toBe(c);
    }
    expect(toSectorColor("unknown")).toBe("blue");
    expect(toSectorColor(null)).toBe("blue");
    expect(toSectorColor(undefined)).toBe("blue");
  });
});
