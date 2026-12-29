import { expect, it } from "vitest";
import { groupKey, recommendK } from "../../src/lib/clustering/groups";

it("memilih skor tertinggi termasuk ketika semuanya negatif", () => {
  expect(recommendK([{ k: 2, silhouette: -0.4 }, { k: 3, silhouette: -0.1 }])).toBe(3);
});
it("mengabaikan skor yang tidak tersedia", () => {
  expect(recommendK([{ k: 2, silhouette: null }])).toBeUndefined();
});
it("mencocokkan anggota tanpa bergantung urutan", () => {
  expect(groupKey([10, 3])).toBe(groupKey([3, 10]));
  expect(groupKey([10, 3])).not.toBe(groupKey([3, 11]));
});
