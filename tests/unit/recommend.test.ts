import { describe, expect, it } from "vitest";
import {
  budgetFitScore,
  rankSimilarOpportunities,
  scoreOpportunities,
  type ScorableOpportunity,
} from "@/lib/recommend/score";

const sample: ScorableOpportunity[] = [
  {
    id: 1,
    slug: "lele",
    sectorSlug: "perikanan",
    sectorName: "Perikanan",
    districtSlug: "muara-sentosa",
    districtName: "Muara Sentosa",
    investmentValue: BigInt(400_000_000),
    estRoiPercent: 28,
    paybackYears: 2.5,
    landAreaHa: 0.5,
    jobsEstimate: 10,
    featured: false,
  },
  {
    id: 2,
    slug: "resort",
    sectorSlug: "pariwisata",
    sectorName: "Pariwisata",
    districtSlug: "pantai-karang-biru",
    districtName: "Pantai Karang Biru",
    investmentValue: BigInt(60_000_000_000),
    estRoiPercent: 11,
    paybackYears: 9,
    landAreaHa: 5,
    jobsEstimate: 300,
    featured: true,
  },
  {
    id: 3,
    slug: "tambak",
    sectorSlug: "perikanan",
    sectorName: "Perikanan",
    districtSlug: "sari-mekar",
    districtName: "Sari Mekar",
    investmentValue: BigInt(900_000_000),
    estRoiPercent: 24,
    paybackYears: 3.5,
    landAreaHa: 1.5,
    jobsEstimate: 18,
    featured: false,
  },
];

describe("recommendation & similarity scoring", () => {
  it("scores exact budget match as 1 and near match as partial", () => {
    expect(budgetFitScore(500_000_000, "kecil")).toBe(1);
    expect(budgetFitScore(1_500_000_000, "kecil")).toBe(0.5);
    expect(budgetFitScore(100_000_000_000, "kecil")).toBe(0);
  });

  it("ranks matching sector, district, budget, and priority highest with specific reason", () => {
    const res = scoreOpportunities(
      sample,
      {
        sectors: ["perikanan"],
        districts: ["muara-sentosa"],
        budget: "kecil",
        priority: "payback",
      },
      "id",
      3,
    );
    expect(res[0].item.slug).toBe("lele");
    expect(res[0].scorePercent).toBeGreaterThan(90);
    expect(res[0].reason).toContain("Perikanan");
    expect(res[0].reason).toContain("Muara Sentosa");
  });

  it("ranks similar opportunities preferring same sector and close numeric scale", () => {
    const sim = rankSimilarOpportunities(sample[0], sample, 2);
    expect(sim[0].slug).toBe("tambak");
  });
});
