import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { balikModal, opportunities } from "../../prisma/seed-data/opportunities";

describe("balik modal dari ROI", () => {
  it.each([
    [9, 11.1],
    [16, 6.3],
    [20, 5],
    [32, 3.1],
  ])("ROI %d%% per tahun = %d tahun", (roi, tahun) => {
    expect(balikModal(roi)).toBe(tahun);
  });

  it("dipakai oleh semua peluang seed", () => {
    expect(opportunities).toHaveLength(40);
    for (const o of opportunities) {
      expect(o.paybackYears, o.slug).toBe(Math.round(1000 / o.estRoiPercent) / 10);
    }
  });
});

describe("foto peluang seed", () => {
  it("satu gambar per peluang, filenya ada, dan semua yang terbit punya foto sendiri", () => {
    for (const o of opportunities) {
      expect(o.images, o.slug).toHaveLength(1);
      const { url } = o.images[0];
      expect(o.coverImageUrl, o.slug).toBe(url);
      expect(existsSync(path.join("public", url)), url).toBe(true);
      if (o.status === "PUBLISHED") expect(url).toBe(`/images/peluang/${o.slug}.webp`);
    }
  });
});
