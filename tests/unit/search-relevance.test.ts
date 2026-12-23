import { describe, expect, it } from "vitest";
import { keywordTokens, scoreRelevance } from "@/lib/search/relevance";

const item = {
  titleId: "Lahan Tambak Udang Vaname",
  titleEn: "Vannamei Shrimp Pond Land",
  summaryId: "Peluang budidaya di pesisir dengan akses jalan desa.",
  summaryEn: "Aquaculture opportunity on the coast with village road access.",
};

describe("keywordTokens", () => {
  it("huruf kecil, unik, buang kata < 2 huruf", () => {
    expect(keywordTokens("Lahan  LAHAN a pesisir x  Jalan")).toEqual(["lahan", "pesisir", "jalan"]);
    expect(keywordTokens("")).toEqual([]);
    expect(keywordTokens("   ")).toEqual([]);
  });
});

describe("scoreRelevance", () => {
  it("100 bila semua kata cocok sebagai kata utuh di judul", () => {
    expect(scoreRelevance(["lahan", "udang"], item)).toBe(100);
    expect(scoreRelevance(["shrimp"], item)).toBe(100);
  });

  it("judul lebih tinggi daripada ringkasan; potongan judul di antaranya", () => {
    const title = scoreRelevance(["tambak"], item); // kata utuh di judul = 3
    const partial = scoreRelevance(["tamba"], item); // potongan di judul = 2
    const summary = scoreRelevance(["pesisir"], item); // ringkasan = 1
    expect(title).toBe(100);
    expect(partial).toBe(67);
    expect(summary).toBe(33);
    expect(title).toBeGreaterThan(partial);
    expect(partial).toBeGreaterThan(summary);
  });

  it("0 tanpa kata atau tanpa kecocokan", () => {
    expect(scoreRelevance([], item)).toBe(0);
    expect(scoreRelevance(["pabrik", "semen"], item)).toBe(0);
  });

  it("selalu bilangan bulat 0..100", () => {
    const cases = [["lahan", "pabrik", "pesisir"], ["tamba", "akses"], ["udang"], ["zz"], ["vaname", "jalan", "x1"]];
    for (const c of cases) {
      const s = scoreRelevance(c, item);
      expect(Number.isInteger(s)).toBe(true);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual(100);
    }
    expect(scoreRelevance(["lahan", "pabrik", "pesisir"], item)).toBe(44); // (3+0+1)/9
  });
});
