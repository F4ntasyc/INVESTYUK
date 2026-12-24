import { describe, expect, it } from "vitest";
import {
  scoreOpportunities,
  type RecommendPreferences,
  type ScorableOpportunity,
} from "@/lib/recommend/score";

const buat = (
  id: number,
  sektor: string,
  kecamatan: string,
  juta: number,
  roi: number,
  payback: number,
  jobs: number | null,
  featured = false,
): ScorableOpportunity => ({
  id,
  slug: `p${id}`,
  sectorSlug: sektor,
  sectorName: sektor,
  districtSlug: kecamatan,
  districtName: kecamatan,
  investmentValue: BigInt(juta) * BigInt(1_000_000),
  estRoiPercent: roi,
  paybackYears: payback,
  landAreaHa: null,
  jobsEstimate: jobs,
  featured,
});

const data = [
  buat(1, "perikanan", "muara-sentosa", 400, 28, 2.5, 10),
  buat(2, "pariwisata", "pantai-karang-biru", 60_000, 11, 9, 300, true),
  buat(3, "perikanan", "sari-mekar", 900, 24, 3.5, 18),
  buat(4, "energi", "gunung-damar", 30_000, 14, 7, null),
  buat(5, "perikanan", "muara-sentosa", 2_500, 19, 4.2, 40, true),
];

const pilihan: [string, RecommendPreferences, string[]][] = [
  ["tanpa pilihan", {}, []],
  ["sektor saja", { sectors: ["perikanan"] }, []],
  [
    "pilihan awal Beranda",
    { sectors: ["perikanan"], budget: "menengah", priority: "payback" },
    ["sektor", "modal", "prioritas"],
  ],
  [
    "semua kriteria",
    { sectors: ["perikanan"], districts: ["muara-sentosa"], budget: "kecil", priority: "roi" },
    ["sektor", "lokasi", "modal", "prioritas"],
  ],
  ["lokasi dan tenaga kerja", { districts: ["gunung-damar"], priority: "jobs" }, []],
];

describe("rincian skor rekomendasi", () => {
  it.each(pilihan)("%s: jumlah rincian sama dengan skor", (_nama, prefs, kriteria) => {
    const hasil = scoreOpportunities(data, prefs, "id", data.length);
    expect(hasil).toHaveLength(data.length);
    for (const r of hasil) {
      const jumlah = r.rincian.reduce((a, k) => a + k.nilai, 0);
      expect(jumlah).toBeCloseTo(r.score, 10);
      expect(r.rincian.every((k) => k.nilai >= 0)).toBe(true);
      if (kriteria.length) expect(r.rincian.map((k) => k.kriteria)).toEqual(kriteria);
    }
  });

  it("bobot dihitung ulang bila ada kriteria yang kosong", () => {
    const [teratas] = scoreOpportunities(
      data,
      { sectors: ["perikanan"], budget: "kecil" },
      "id",
      1,
    );
    expect(teratas.rincian[0].nilai).toBeCloseTo(0.35 / 0.6, 10);
    expect(teratas.rincian[1].nilai).toBeCloseTo(0.25 / 0.6, 10);
    expect(teratas.scorePercent).toBe(100);
  });

  it("urutan, persen, dan alasan sama dengan rumus sebelum rincian ditambahkan", () => {
    // Dicatat dengan menjalankan versi lama score.ts pada data dan pilihan yang sama.
    const lama: [number, number][][] = [
      [[5, 80], [1, 70], [3, 60], [2, 50], [4, 32]],
      [[5, 100], [1, 100], [3, 100], [2, 0], [4, 0]],
      [[5, 93], [3, 81], [1, 77], [4, 23], [2, 8]],
      [[1, 100], [3, 75], [5, 71], [4, 4], [2, 0]],
      [[2, 50], [4, 50], [5, 7], [3, 3], [1, 2]],
    ];
    pilihan.forEach(([, prefs], i) => {
      const hasil = scoreOpportunities(data, prefs, "id", data.length);
      expect(hasil.map((r) => [r.item.id, r.scorePercent])).toEqual(lama[i]);
    });
    expect(scoreOpportunities(data, pilihan[2][1], "id", 1)[0].reason).toBe(
      "Cocok: sektor perikanan, sesuai kisaran modal, balik modal 4,2 tahun",
    );
  });
});
