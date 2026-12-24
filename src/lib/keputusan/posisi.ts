// Letak satu peluang di antara peluang lain. Semua angka di sini "makin besar makin tinggi";
// balik modal dikirim sebagai bilangan negatif supaya yang tercepat berada paling atas.

export type Posisi =
  | { jenis: "atas" | "bawah" | "sama" }
  | { jenis: "lebih" | "kurang"; n: number };

/** Dihitung ketat: nilai yang sama tidak dihitung. Null bila tidak ada pembandingnya. */
export function posisi(ini: number, lain: readonly number[]): Posisi | null {
  if (lain.length === 0) return null;
  const dibawah = lain.filter((v) => v < ini).length;
  const diatas = lain.filter((v) => v > ini).length;
  if (dibawah === 0 && diatas === 0) return { jenis: "sama" };
  if (dibawah === lain.length) return { jenis: "atas" };
  if (diatas === lain.length) return { jenis: "bawah" };
  return dibawah >= diatas ? { jenis: "lebih", n: dibawah } : { jenis: "kurang", n: diatas };
}

/** Letak 0..100 di garis dari nilai terkecil ke terbesar. */
export function buatSkala(semua: readonly number[], logaritmik = false) {
  const f = (v: number) => (logaritmik ? Math.log10(Math.max(1, v)) : v);
  const a = Math.min(...semua.map(f));
  const b = Math.max(...semua.map(f));
  return (v: number) => (b > a ? Math.round(((f(v) - a) / (b - a)) * 10000) / 100 : 50);
}
