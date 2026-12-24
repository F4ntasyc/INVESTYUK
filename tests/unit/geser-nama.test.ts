import { describe, expect, it } from "vitest";
import { geserNama, type Kotak } from "@/lib/peta/geser-nama";

const kotak = (x: number, y: number, w = 80, h = 30): Kotak => ({ x, y, w, h });
const pindah = (k: Kotak, g: { dx: number; dy: number }) => ({ ...k, x: k.x + g.dx, y: k.y + g.dy });
const tabrak = (a: Kotak, b: Kotak) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe("geserNama", () => {
  it("membiarkan nama yang tidak tertutup", () => {
    expect(geserNama([kotak(0, 0)], [kotak(200, 200, 42, 45)])).toEqual([{ dx: 0, dy: 0 }]);
  });
  it("menggeser nama yang tertutup pin tanpa menimpa nama lain", () => {
    const nama = [kotak(100, 100), kotak(100, 140), kotak(100, 60)];
    const pin = [kotak(120, 95, 42, 45), kotak(150, 90, 42, 45)];
    const jadi = geserNama(nama, pin).map((g, i) => pindah(nama[i], g));
    for (const [i, a] of jadi.entries()) {
      for (const p of pin) expect(tabrak(a, p)).toBe(false);
      for (const b of jadi.slice(i + 1)) expect(tabrak(a, b)).toBe(false);
    }
  });
  it("tidak memindahkan nama bila tidak ada tempat", () => {
    expect(geserNama([kotak(0, 0)], [kotak(-500, -500, 1000, 1000)])).toEqual([{ dx: 0, dy: 0 }]);
  });
});
