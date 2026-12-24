export type Kotak = { x: number; y: number; w: number; h: number };

const LANGKAH = 6;
const JAUH = 120;
/** Semua geseran yang mungkin, yang terdekat dulu; naik-turun didahulukan dari menyamping. */
const GESERAN = (() => {
  const n = JAUH / LANGKAH;
  const deret = Array.from({ length: 2 * n + 1 }, (_, i) => (i - n) * LANGKAH);
  return deret
    .flatMap((dx) => deret.map((dy) => ({ dx, dy, jarak: Math.hypot(dx * 1.4, dy) })))
    .sort((a, b) => a.jarak - b.jarak);
})();

const bertabrakan = (a: Kotak, b: Kotak) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * Geseran terkecil (px) supaya tiap nama tidak tertutup penghalang dan tidak menimpa nama
 * lain. Nama yang sudah bebas tidak bergeser; yang tidak menemukan tempat juga dibiarkan.
 */
export function geserNama(nama: Kotak[], halangan: Kotak[]): { dx: number; dy: number }[] {
  const terhalang = nama.map((n) => halangan.some((h) => bertabrakan(n, h)));
  const isi = nama.filter((_, i) => !terhalang[i]);
  return nama.map((n, i) => {
    if (!terhalang[i]) return { dx: 0, dy: 0 };
    const tempat = GESERAN.find(({ dx, dy }) => {
      const k = { ...n, x: n.x + dx, y: n.y + dy };
      return ![...halangan, ...isi].some((h) => bertabrakan(k, h));
    });
    if (!tempat) return { dx: 0, dy: 0 };
    isi.push({ ...n, x: n.x + tempat.dx, y: n.y + tempat.dy });
    return { dx: tempat.dx, dy: tempat.dy };
  });
}
