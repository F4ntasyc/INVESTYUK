// Preprocessing fitur numerik K-Means (PRD FR-AI-08).

export const FEATURES = [
  "investmentValue",
  "estRoiPercent",
  "paybackYears",
  "jobsEstimate",
  "landAreaHa",
] as const;

export type ClusterInput = {
  id: number;
  investmentValue: bigint;
  estRoiPercent: number;
  paybackYears: number;
  jobsEstimate: number | null;
  landAreaHa: number | null;
};

// Median untuk mengisi fitur opsional yang kosong.
function median(values: (number | null)[]): number {
  const sorted = values
    .filter((v): v is number => v !== null)
    .sort((a, b) => a - b);

  const n = sorted.length;
  if (!n) return 0;

  const mid = Math.floor(n / 2);

  return n % 2
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function prepareFeatures(data: ClusterInput[]) {
  if (!data.length) {
    throw new Error("Dataset clustering kosong.");
  }

  const jobsMedian = median(data.map((d) => d.jobsEstimate));
  const landMedian = median(data.map((d) => d.landAreaHa));

  const rows = data.map((d) => [
    d.investmentValue < BigInt(0)
      ? NaN
      : Math.log1p(Number(d.investmentValue)),
    d.estRoiPercent,
    d.paybackYears,
    d.jobsEstimate ?? jobsMedian,
    d.landAreaHa ?? landMedian,
  ]);

  if (rows.some((row) => !row.every(Number.isFinite))) {
    throw new Error("Nilai fitur clustering tidak valid.");
  }

  const min = FEATURES.map(() => Infinity);
  const max = FEATURES.map(() => -Infinity);

  for (const row of rows) {
    row.forEach((value, i) => {
      min[i] = Math.min(min[i], value);
      max[i] = Math.max(max[i], value);
    });
  }

  const points = rows.map((row) =>
    row.map((value, i) => {
      const range = max[i] - min[i];
      return range === 0 ? 0 : (value - min[i]) / range;
    }),
  );

  return {
    ids: data.map((d) => d.id),
    points,
    normalization: {
      min,
      max,
      logTransform: "investmentValue",
      jobsMedian,
      landMedian,
    },
  };
}