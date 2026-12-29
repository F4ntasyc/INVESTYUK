export function recommendK(rows: { k: number; silhouette: number | null }[]) {
  let best = -Infinity;
  let k: number | undefined;
  for (const row of rows) {
    if (row.silhouette !== null && row.silhouette > best) {
      best = row.silhouette;
      k = row.k;
    }
  }
  return k;
}

// Urutan centroid bisa berubah. Cocokkan seluruh ID anggota.
export function groupKey(ids: number[]) {
  return [...ids].sort((a, b) => a - b).join(",");
}
