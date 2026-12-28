// Input berupa points dari prepareFeatures, dalam urutan ID yang konsisten.
export function squaredDistance(a: number[], b: number[]) {
  return a.reduce((sum, x, i) => sum + (x - b[i]) ** 2, 0);
}

export function kmeans(points: number[][], k = 4) {
  const dim = points[0]?.length;
  if (!dim || points.some(p => p.length !== dim || !p.every(Number.isFinite))) {
    throw new Error("Matriks fitur tidak valid.");
  }
  if (!Number.isInteger(k) || k < 2 || k > 6 || k > points.length) {
    throw new Error("K harus 2–6 dan tidak melebihi jumlah peluang.");
  }

  // K-Means++ dengan seed tetap. Simpan jarak terdekat setiap titik.
  let seed = 42;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  }
  let centroids = [points[Math.floor(random() * points.length)].slice()];
  const weights = points.map(() => Infinity);
  while (centroids.length < k) {
    const last = centroids[centroids.length - 1];
    let total = 0;
    points.forEach((p, i) => {
      weights[i] = Math.min(weights[i], squaredDistance(p, last));
      total += weights[i];
    });
    if (!total) throw new Error("Jumlah titik unik kurang dari K.");
    let target = random() * total;
    let chosen = 0;
    for (let i = 0; i < weights.length; i++) {
      if (weights[i] > 0) chosen = i;
      target -= weights[i];
      if (target < 0) break;
    }
    centroids.push(points[chosen].slice());
  }

  let labels = points.map(() => -1);
  for (let iterations = 1; iterations <= 100; iterations++) {
    const counts = centroids.map(() => 0);
    const errors: number[] = [];
    const next = points.map((p, i) => {
      // Pertahankan kelompok sebelumnya jika jaraknya sama.
      let best = Math.max(0, labels[i]);
      let distance = squaredDistance(p, centroids[best]);
      for (let j = 0; j < k; j++) {
        if (j === best) continue;
        const d = squaredDistance(p, centroids[j]);
        if (d < distance) {
          best = j;
          distance = d;
        }
      }
      counts[best]++;
      errors.push(distance);
      return best;
    });

    // Isi kelompok kosong dari kelompok yang memiliki lebih dari satu anggota.
    for (let j = 0; j < k; j++) {
      if (counts[j]) continue;
      let farthest = -1;
      next.forEach((group, i) => {
        if (counts[group] > 1 && (farthest < 0 || errors[i] > errors[farthest])) {
          farthest = i;
        }
      });
      counts[next[farthest]]--;
      next[farthest] = j;
      counts[j]++;
    }

    if (next.every((group, i) => group === labels[i])) {
      return { labels, centroids, counts, iterations };
    }
    labels = next;
    centroids = counts.map(() => Array<number>(dim).fill(0));
    points.forEach((p, i) => {
      const sum = centroids[labels[i]];
      for (let d = 0; d < dim; d++) sum[d] += p[d];
    });
    centroids = centroids.map((sum, j) => sum.map(x => x / counts[j]));
  }
  throw new Error("K-Means belum konvergen setelah 100 iterasi.");
}
