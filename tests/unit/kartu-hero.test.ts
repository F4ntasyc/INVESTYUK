import { describe, expect, it } from "vitest";
import { letakKartu } from "@/lib/beranda/kartu-hero";

describe("letakKartu", () => {
  it.each([
    ["desktop", { W: 860, H: 560 }, { w: 250, h: 150 }, false],
    ["HP", { W: 390, H: 330 }, { w: 230, h: 130 }, true],
  ] as const)("kartu selalu di dalam area peta dan garisnya tersambung (%s)", (_, area, kartu, hp) => {
    for (let px = 0; px <= area.W; px += 10)
      for (let py = 0; py <= area.H; py += 10)
        for (const kanan of [true, false])
          for (const bawah of [true, false]) {
            const l = letakKartu({ titik: { x: px, y: py }, area, kartu, hp, sisi: [kanan, bawah] });
            expect(l.x).toBeGreaterThanOrEqual(0);
            expect(l.y).toBeGreaterThanOrEqual(0);
            expect(l.x + kartu.w).toBeLessThanOrEqual(area.W);
            expect(l.y + kartu.h).toBeLessThanOrEqual(area.H);
            expect(l.ujungX).toBeGreaterThanOrEqual(l.x);
            expect(l.ujungX).toBeLessThanOrEqual(l.x + kartu.w);
            expect(l.ujungY).toBeGreaterThanOrEqual(l.y);
            expect(l.ujungY).toBeLessThanOrEqual(l.y + kartu.h);
          }
  });
});
