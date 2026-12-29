import { kmeans, squaredDistance } from "./kmeans";

// Gunakan hasil yang sama untuk metrik dan keanggotaan cluster.
export function evaluateK(points: number[][], k: number) {
  const result = kmeans(points, k);
  const { labels, counts, centroids } = result;
  let inertia = 0;
  let score = 0;

  points.forEach((p, i) => {
    const own = labels[i];
    inertia += squaredDistance(p, centroids[own]);
    if (counts[own] === 1) return; // Silhouette anggota tunggal = 0.

    const sums = counts.map(() => 0);
    points.forEach((q, j) => {
      sums[labels[j]] += Math.sqrt(squaredDistance(p, q));
    });
    const a = sums[own] / (counts[own] - 1);
    let b = Infinity;
    counts.forEach((size, group) => {
      if (group !== own) b = Math.min(b, sums[group] / size);
    });
    if (a || b) score += (b - a) / Math.max(a, b);
  });

  const silhouette = k === points.length ? null : score / points.length;
  return { ...result, k, inertia, silhouette };
}

// Deret inertia untuk grafik elbow, hanya K dengan silhouette terdefinisi.
export function compareK(points: number[][]) {
  const unique = new Set(points.map(p => p.join(","))).size;
  const limit = Math.min(6, unique, points.length - 1);
  const rows = [];
  for (let k = 2; k <= limit; k++) {
    const { inertia, silhouette, counts } = evaluateK(points, k);
    rows.push({ k, inertia, silhouette, counts });
  }
  return rows;
}
