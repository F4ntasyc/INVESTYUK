// Skor rekomendasi dalam poin bulat untuk ditampilkan. Tidak menghitung skor baru:
// hanya membulatkan rincian dari score.ts supaya jumlahnya sama dengan skor yang tampil.
import type { KontribusiSkor } from "./score";

export const KRITERIA_POIN = ["sektor", "modal", "lokasi", "prioritas"] as const;

export type PoinKriteria = {
  kriteria: (typeof KRITERIA_POIN)[number];
  /** null bila pilihannya dikosongkan, jadi kriteria ini tidak dinilai. */
  nilai: { poin: number; penuh: number } | null;
};

/** Persen bulat berjumlah 100; sisa pembulatan diberikan ke pecahan terbesar. */
function bulatkanPenuh(persen: number[]): number[] {
  const hasil = persen.map(Math.floor);
  const urutan = persen
    .map((p, i) => ({ i, sisa: p - hasil[i] }))
    .sort((a, b) => b.sisa - a.sisa || a.i - b.i);
  const kurang = Math.round(persen.reduce((a, b) => a + b, 0)) - hasil.reduce((a, b) => a + b, 0);
  for (const { i } of urutan.slice(0, kurang)) hasil[i] += 1;
  return hasil;
}

/**
 * Poin tiap kriteria, berjumlah tepat `skor` (persen bulat). Null bila tidak ada satu pun
 * pilihan yang diisi. Selisih pembulatan dibebankan ke kriteria yang cocok sebagian; bila
 * tidak ada, poin dan poin penuh satu kriteria digeser bersama supaya tetap terbaca penuh.
 */
export function poinKriteria(rincian: KontribusiSkor[], skor: number): PoinKriteria[] | null {
  const dinilai = KRITERIA_POIN.flatMap((kriteria) => {
    const r = rincian.find((x) => x.kriteria === kriteria);
    return r ? [{ kriteria, asli: r.nilai * 100, asliPenuh: r.penuh * 100 }] : [];
  });
  if (dinilai.length === 0) return null;

  const penuh = bulatkanPenuh(dinilai.map((d) => d.asliPenuh));
  const baris = dinilai.map((d, i) => {
    const jenis = d.asli >= d.asliPenuh - 1e-9 ? "penuh" : d.asli <= 1e-9 ? "nol" : "sebagian";
    const poin =
      jenis === "penuh" ? penuh[i] : jenis === "nol" ? 0 : Math.min(penuh[i], Math.round(d.asli));
    return { ...d, jenis, poin, penuh: penuh[i] };
  });

  for (;;) {
    const beda = skor - baris.reduce((a, b) => a + b.poin, 0);
    if (beda === 0) break;
    const arah = Math.sign(beda);
    // Yang paling jauh dari nilai aslinya ke arah yang dibutuhkan digeser lebih dulu.
    const palingPerlu = (calon: typeof baris) =>
      calon.sort((a, b) => arah * (b.asli - b.poin) - arah * (a.asli - a.poin))[0];
    const sebagian = palingPerlu(
      baris.filter(
        (b) => b.jenis === "sebagian" && b.poin + arah >= 0 && b.poin + arah <= b.penuh,
      ),
    );
    const geser = sebagian ?? palingPerlu(baris.filter((b) => b.jenis === "penuh"));
    if (!geser) break;
    geser.poin += arah;
    if (geser !== sebagian) geser.penuh += arah;
  }

  return KRITERIA_POIN.map((kriteria) => {
    const b = baris.find((x) => x.kriteria === kriteria);
    return { kriteria, nilai: b ? { poin: b.poin, penuh: b.penuh } : null };
  });
}

export type Kecocokan = "sangat" | "cocok" | "cukup" | "kurang";

export function kecocokan(skor: number): Kecocokan {
  return skor >= 80 ? "sangat" : skor >= 60 ? "cocok" : skor >= 40 ? "cukup" : "kurang";
}
