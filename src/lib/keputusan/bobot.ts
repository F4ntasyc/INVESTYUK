import { poinKriteria, type PoinKriteria } from "@/lib/recommend/poin";
import { scoreOpportunities } from "@/lib/recommend/score";
import { tanpaPilihan, type PilihanRek } from "./rekomendasi";

/**
 * Pembagian 100 poin untuk pilihan ini; tanpa pilihan, seolah semuanya diisi. Diambil dari
 * rumus di score.ts lewat satu peluang yang cocok penuh, supaya bobotnya tidak ditulis dua kali.
 */
export function bobotUntuk(p: PilihanRek): PoinKriteria[] {
  const semua = tanpaPilihan(p);
  const [contoh] = scoreOpportunities(
    [
      {
        id: 0,
        slug: "",
        sectorSlug: "s",
        sectorName: "",
        districtSlug: "k",
        districtName: "",
        investmentValue: BigInt(1),
        estRoiPercent: 1,
        paybackYears: 1,
        landAreaHa: null,
        jobsEstimate: 1,
        featured: false,
      },
    ],
    {
      sectors: semua || p.sektor.length ? ["s"] : [],
      districts: semua || p.kecamatan.length ? ["k"] : [],
      budget: semua || p.modal ? "kecil" : undefined,
      priority: semua || p.prioritas ? "payback" : undefined,
    },
    "id",
    1,
  );
  return poinKriteria(contoh.rincian, contoh.scorePercent) ?? [];
}
