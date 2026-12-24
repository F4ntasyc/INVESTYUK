import { describe, expect, it } from "vitest";
import { kecocokan, poinKriteria } from "@/lib/recommend/poin";
import {
  scoreOpportunities,
  type RecommendPreferences,
  type ScorableOpportunity,
} from "@/lib/recommend/score";
import { opportunities } from "../../prisma/seed-data/opportunities";

const data: ScorableOpportunity[] = opportunities.map((o, i) => ({
  id: i + 1,
  slug: o.slug,
  sectorSlug: o.sector,
  sectorName: o.sector,
  districtSlug: o.district,
  districtName: o.district,
  investmentValue: BigInt(o.investmentValue),
  estRoiPercent: o.estRoiPercent,
  paybackYears: o.paybackYears,
  landAreaHa: null,
  jobsEstimate: o.jobsEstimate ?? null,
  featured: false,
}));

const unik = (nilai: string[]) => [undefined, ...new Set(nilai)];

function* semuaPilihan(): Generator<RecommendPreferences> {
  for (const sektor of unik(data.map((o) => o.sectorSlug)))
    for (const kecamatan of unik(data.map((o) => o.districtSlug)))
      for (const budget of [undefined, "kecil", "menengah", "besar"] as const)
        for (const priority of [undefined, "payback", "roi", "jobs"] as const)
          yield {
            sectors: sektor ? [sektor] : [],
            districts: kecamatan ? [kecamatan] : [],
            budget,
            priority,
          };
}

const poin = (prefs: RecommendPreferences, slug: string) => {
  const r = scoreOpportunities(data, prefs, "id", data.length).find((x) => x.item.slug === slug)!;
  return { skor: r.scorePercent, kriteria: poinKriteria(r.rincian, r.scorePercent) };
};

describe("poinKriteria", () => {
  it("berjumlah sama dengan skor untuk semua kombinasi pilihan", () => {
    const salah: unknown[] = [];
    let diperiksa = 0;
    for (const prefs of semuaPilihan()) {
      for (const r of scoreOpportunities(data, prefs, "id", data.length)) {
        const k = poinKriteria(r.rincian, r.scorePercent);
        if (!k) continue;
        diperiksa++;
        const nilai = k.flatMap((x) => x.nilai ?? []);
        const jumlah = nilai.reduce((a, x) => a + x.poin, 0);
        const penuh = nilai.reduce((a, x) => a + x.penuh, 0);
        const wajar = nilai.every((x) => x.poin >= 0 && x.poin <= x.penuh);
        if (jumlah !== r.scorePercent || Math.abs(penuh - 100) > 1 || !wajar)
          salah.push({ prefs, slug: r.item.slug, skor: r.scorePercent, nilai });
      }
    }
    expect(diperiksa).toBeGreaterThan(10_000);
    expect(salah.slice(0, 3)).toEqual([]);
  });

  it("memakai bobot asli bila semua kriteria diisi", () => {
    const { kriteria } = poin(
      {
        sectors: ["perikanan"],
        districts: ["muara-sentosa"],
        budget: "kecil",
        priority: "payback",
      },
      "tambak-udang-vaname-skala-kecil",
    );
    expect(kriteria?.map((k) => [k.kriteria, k.nilai?.penuh])).toEqual([
      ["sektor", 35],
      ["modal", 25],
      ["lokasi", 20],
      ["prioritas", 20],
    ]);
  });

  it("membagi poin kriteria yang dikosongkan ke yang lain", () => {
    const { kriteria } = poin(
      { sectors: ["perikanan"], budget: "kecil" },
      "tambak-udang-vaname-skala-kecil",
    );
    expect(kriteria?.map((k) => k.nilai?.penuh ?? null)).toEqual([58, 42, null, null]);
  });

  it("tidak memberi poin bila semua pilihan kosong", () => {
    expect(poin({}, "tambak-udang-vaname-skala-kecil").kriteria).toBeNull();
  });
});

describe("kecocokan", () => {
  it.each([
    [100, "sangat"],
    [80, "sangat"],
    [79, "cocok"],
    [60, "cocok"],
    [59, "cukup"],
    [40, "cukup"],
    [39, "kurang"],
    [0, "kurang"],
  ])("%d = %s", (skor, label) => {
    expect(kecocokan(skor)).toBe(label);
  });
});
