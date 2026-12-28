import { describe, expect, it } from "vitest";
import { compareK, evaluateK } from "../../src/lib/clustering/evaluation";

describe("Evaluasi K-Means", () => {
  it("menghitung inertia dan silhouette dengan jarak yang sesuai", () => {
    const result = evaluateK([[0], [0.1], [0.9], [1]], 2);
    expect(result.inertia).toBeCloseTo(0.01, 8);
    expect(result.silhouette).toBeCloseTo(1 - 0.05 / 0.95 - 0.05 / 0.85, 8);
  });

  it("memberi skor nol pada anggota tunggal", () => {
    expect(evaluateK([[0], [0], [1]], 2).silhouette).toBeCloseTo(2 / 3);
  });

  it("mengembalikan null jika semua kelompok beranggota tunggal", () => {
    expect(evaluateK([[0], [1]], 2).silhouette).toBeNull();
  });

  it("membatasi K sesuai jumlah titik unik dan jumlah data", () => {
    expect(compareK([[0], [0], [1]]).map(r => r.k)).toEqual([2]);
    expect(compareK([[0], [1]])).toEqual([]);
    expect(compareK([[0], [0], [0]])).toEqual([]);
  });

  it("menyediakan data grafik untuk K 2 sampai 6", () => {
    const rows = compareK(Array.from({ length: 8 }, (_, i) => [i / 7]));
    expect(rows.map(r => r.k)).toEqual([2, 3, 4, 5, 6]);
    for (const row of rows) expect(row.counts.reduce((a, b) => a + b)).toBe(8);
  });
});
