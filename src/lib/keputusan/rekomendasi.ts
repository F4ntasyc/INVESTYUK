// Pilihan pengunjung di alamat /rekomendasi. Nama parameter tidak boleh berubah.
import { MODAL } from "@/lib/peluang/kueri";
import type { BudgetPreset, RecommendPriority } from "@/lib/recommend/score";

export const PRIORITAS = ["payback", "roi", "jobs"] as const satisfies readonly RecommendPriority[];

export type PilihanRek = {
  sektor: string[];
  kecamatan: string[];
  modal?: BudgetPreset;
  prioritas?: RecommendPriority;
};

export const PILIHAN_KOSONG: PilihanRek = { sektor: [], kecamatan: [] };

const daftar = (v: string | string[] | undefined, dikenal: readonly string[]) => [
  ...new Set([v ?? []].flat().map((s) => s.trim())),
].filter((s) => dikenal.includes(s));

/** Slug yang tidak dikenal diabaikan, supaya tidak ikut dinilai sebagai pilihan. */
export function bacaPilihan(
  sp: Record<string, string | string[] | undefined>,
  sektor: readonly string[],
  kecamatan: readonly string[],
): PilihanRek {
  return {
    sektor: daftar(sp.sektor, sektor),
    kecamatan: daftar(sp.kecamatan, kecamatan),
    modal: MODAL.find((m) => m === sp.modal),
    prioritas: PRIORITAS.find((p) => p === sp.prioritas),
  };
}

export const tanpaPilihan = (p: PilihanRek) =>
  !p.sektor.length && !p.kecamatan.length && !p.modal && !p.prioritas;

export function alamatRekomendasi(p: PilihanRek): string {
  const u = new URLSearchParams();
  p.sektor.forEach((s) => u.append("sektor", s));
  p.kecamatan.forEach((k) => u.append("kecamatan", k));
  if (p.modal) u.set("modal", p.modal);
  if (p.prioritas) u.set("prioritas", p.prioritas);
  const teks = u.toString();
  return teks ? `/rekomendasi?${teks}` : "/rekomendasi";
}
