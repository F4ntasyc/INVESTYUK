import { describe, expect, it } from "vitest";
import { cosineSimilarity, filterSemanticMatches, hasExactPhrase, isVector, rankSemantic } from "../../src/lib/ai/semantic-search";

describe("cosineSimilarity", () => {
  it("mengukur arah vektor dan menangani vektor kosong atau nol", () => {
    expect(cosineSimilarity([1, 0], [2, 0])).toBeCloseTo(1);
    expect(cosineSimilarity([1, 0], [0, 1])).toBe(0);
    expect(cosineSimilarity([1, 0], [-1, 0])).toBeCloseTo(-1);
    expect(cosineSimilarity([0, 0], [1, 0])).toBe(0);
    expect(cosineSimilarity([1], [1, 0])).toBe(0);
  });

  it("menolak data JSON yang bukan vektor angka", () => {
    expect(isVector([0.2, 0.4])).toBe(true);
    expect(isVector([0.2, "0.4"])).toBe(false);
    expect(isVector(null)).toBe(false);
  });

  it("mengurutkan berdasarkan skor dan ID saat seri", () => {
    const ranked = rankSemantic([1, 0], [
      { item: { id: 3 }, vector: [0, 1] },
      { item: { id: 2 }, vector: [1, 0] },
      { item: { id: 1 }, vector: [1, 0] },
    ]);
    expect(ranked.map(({ item }) => item.id)).toEqual([1, 2, 3]);
  });

  it("menolak skor rendah seperti kueri ayam pada data contoh", () => {
    expect(filterSemanticMatches([{ score: 0.8214 }, { score: 0.8200 }])).toEqual([]);
    expect(filterSemanticMatches([{ score: 0.850 }, { score: 0.840 }, { score: 0.810 }]))
      .toEqual([{ score: 0.850 }, { score: 0.840 }]);
  });

  it("mencocokkan kata utuh tanpa mencocokkan bagian kata", () => {
    expect(hasExactPhrase("laut", ["Pengolahan Rumput Laut"])).toBe(true);
    expect(hasExactPhrase("air", ["Limbah cair"])).toBe(false);
    expect(hasExactPhrase("air laut", ["Air laut tersedia"])).toBe(true);
  });
});
