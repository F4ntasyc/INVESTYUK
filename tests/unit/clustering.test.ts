import { describe, expect, it } from "vitest";
import {
  prepareFeatures,
  type ClusterInput,
} from "../../src/lib/clustering/features";

const data: ClusterInput[] = [
  {
    id: 1,
    investmentValue: BigInt(100_000_000),
    estRoiPercent: 30,
    paybackYears: 2,
    jobsEstimate: 10,
    landAreaHa: 1,
  },
  {
    id: 2,
    investmentValue: BigInt(1_000_000_000),
    estRoiPercent: 20,
    paybackYears: 5,
    jobsEstimate: null,
    landAreaHa: null,
  },
  {
    id: 3,
    investmentValue: BigInt(10_000_000_000),
    estRoiPercent: 10,
    paybackYears: 8,
    jobsEstimate: 50,
    landAreaHa: 9,
  },
];

describe("K-Means preprocessing", () => {
  it("mempertahankan urutan ID dan lima fitur", () => {
    const { ids, points } = prepareFeatures(data);

    expect(ids).toEqual([1, 2, 3]);
    expect(points).toHaveLength(3);

    for (const point of points) {
      expect(point).toHaveLength(5);
    }
  });

  it("menormalisasi semua fitur ke rentang 0 sampai 1", () => {
    const { points } = prepareFeatures(data);

    for (const value of points.flat()) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1);
    }

    expect(points[0]).toEqual([0, 1, 0, 0, 0]);
    expect(points[2]).toEqual([1, 0, 1, 1, 1]);
  });

  it("menggunakan log transform untuk nilai investasi", () => {
    const { points, normalization } = prepareFeatures(data);

    expect(points[1][0]).toBeCloseTo(0.5, 5);
    expect(normalization.min[0]).toBeCloseTo(
      Math.log1p(100_000_000),
    );
  });

  it("mengisi nilai kosong menggunakan median", () => {
    const { points, normalization } = prepareFeatures(data);

    expect(normalization.jobsMedian).toBe(30);
    expect(normalization.landMedian).toBe(5);
    expect(points[1][3]).toBe(0.5);
    expect(points[1][4]).toBe(0.5);
  });

  it("menangani fitur dengan nilai konstan", () => {
    const { points } = prepareFeatures([data[0], data[0]]);

    expect(points[0]).toEqual([0, 0, 0, 0, 0]);
  });

  it("menangani seluruh fitur opsional yang kosong", () => {
    const rows = data.map((d) => ({
      ...d,
      jobsEstimate: null,
      landAreaHa: null,
    }));

    const { points } = prepareFeatures(rows);

    for (const point of points) {
      expect(point[3]).toBe(0);
      expect(point[4]).toBe(0);
    }
  });

  it("menolak dataset kosong", () => {
    expect(() => prepareFeatures([])).toThrow();
  });

  it("menolak angka yang tidak valid", () => {
    expect(() =>
      prepareFeatures([{ ...data[0], estRoiPercent: NaN }]),
    ).toThrow();
  });
});