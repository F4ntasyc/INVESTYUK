// Pembantu bersama skrip uji mutu. Hanya membaca database.
import { writeFileSync } from "node:fs";

const sel = (v: string | number) => {
  const teks = String(v);
  return /[;"\n\r]/.test(teks) ? `"${teks.replace(/"/g, '""')}"` : teks;
};

/** CSV untuk Excel berbahasa Indonesia: titik koma, UTF-8 dengan BOM, akhir baris LF. */
export function tulisCsv(berkas: string, kepala: string[], baris: (string | number)[][]) {
  const isi = [kepala, ...baris].map((b) => b.map(sel).join(";")).join("\n");
  writeFileSync(berkas, `\uFEFF${isi}\n`, "utf8");
}

/** Pengacak dengan benih tetap (mulberry32), supaya urutannya bisa diulang. */
export function acak<T>(isi: T[], benih: number): T[] {
  let a = benih >>> 0;
  const angka = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
  const hasil = [...isi];
  for (let i = hasil.length - 1; i > 0; i--) {
    const j = Math.floor(angka() * (i + 1));
    [hasil[i], hasil[j]] = [hasil[j], hasil[i]];
  }
  return hasil;
}
