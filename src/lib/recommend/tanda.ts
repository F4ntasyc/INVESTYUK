// Tanda "sesuai / tidak" per pilihan pengunjung, untuk Beranda dan /rekomendasi. Statusnya
// dibaca dari data peluangnya, bukan dari poin: modal yang hampir masuk tetap mendapat poin
// sebagian, tetapi tetap ditandai di luar kisaran.
import { budgetBounds, type RecommendPreferences, type RecommendPriority } from "./score";

export type Tanda =
  | { kriteria: "sektor" | "lokasi"; status: "sesuai" | "lain" }
  | { kriteria: "modal"; status: "sesuai" | "diAtas" | "diBawah" };

/** Hanya untuk pilihan yang diisi. Prioritas tidak diberi tanda. */
export function tandaPilihan(
  { sectors = [], districts = [], budget }: RecommendPreferences,
  o: { sectorSlug: string; districtSlug: string; investmentValue: bigint },
): Tanda[] {
  const tanda: Tanda[] = [];
  if (sectors.length > 0)
    tanda.push({ kriteria: "sektor", status: sectors.includes(o.sectorSlug) ? "sesuai" : "lain" });
  if (budget) {
    const [min, maks] = budgetBounds(budget);
    const nilai = Number(o.investmentValue);
    tanda.push({
      kriteria: "modal",
      status: nilai > maks ? "diAtas" : nilai < min ? "diBawah" : "sesuai",
    });
  }
  if (districts.length > 0)
    tanda.push({
      kriteria: "lokasi",
      status: districts.includes(o.districtSlug) ? "sesuai" : "lain",
    });
  return tanda;
}

export type FaktaUtama =
  | { jenis: "roi" | "balikModal" | "pekerja"; nilai: number };

/** Satu angka yang paling berarti menurut prioritas; tanpa data pekerja, balik modal. */
export function faktaUtama(
  prioritas: RecommendPriority | undefined,
  o: { estRoiPercent: number; paybackYears: number; jobsEstimate: number | null },
): FaktaUtama {
  if (prioritas === "roi") return { jenis: "roi", nilai: o.estRoiPercent };
  if (prioritas === "jobs" && o.jobsEstimate !== null)
    return { jenis: "pekerja", nilai: o.jobsEstimate };
  return { jenis: "balikModal", nilai: o.paybackYears };
}
