import { cariKecamatan } from "./kecamatan";

/** [x, y, lebar, tinggi] dalam satuan peta. */
export type Bidang = readonly [number, number, number, number];

/** Seluruh kabupaten dengan sedikit ruang di atas untuk kecamatan yang terangkat. */
export const BIDANG_PENUH: Bidang = [40, -10, 1580, 750];

/**
 * Bidang pandang untuk wadah berukuran `lebar` x `tinggi` px: seluruh kabupaten, atau mendekat ke
 * kecamatan `fokus`. Mendekat dibatalkan bila hasilnya hampir selebar seluruh peta.
 */
export function hitungBidang(
  fokus: readonly string[] | null,
  lebar: number,
  tinggi: number,
  sempit: boolean,
): Bidang {
  const rasio = Math.max(lebar, 1) / Math.max(tinggi, 1);
  const [px, py, pw, ph] = BIDANG_PENUH;
  const lebarPenuh = Math.max(pw, ph * rasio);
  const penuh: Bidang = [
    px + (pw - lebarPenuh) / 2,
    py + (ph - lebarPenuh / rasio) / 2,
    lebarPenuh,
    lebarPenuh / rasio,
  ];

  const kotak = (fokus ?? []).flatMap((s) => cariKecamatan(s)?.kotak ?? []);
  if (kotak.length === 0) return penuh;
  const tepi = (i: number) => kotak.filter((_, n) => n % 4 === i);
  const x0 = Math.min(...tepi(0));
  const y0 = Math.min(...tepi(1));
  const x1 = Math.max(...tepi(2));
  const y1 = Math.max(...tepi(3));
  const ruang = sempit ? 40 : 84;
  let w = Math.max(x1 - x0 + ruang * 2, sempit ? 520 : 820);
  const h = y1 - y0 + ruang * 2;
  if (w / h < rasio) w = h * rasio;
  if (w >= 1400 && w / rasio >= ph * 0.9) return penuh;
  return [(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - w / rasio / 2 - 8, w, w / rasio];
}
