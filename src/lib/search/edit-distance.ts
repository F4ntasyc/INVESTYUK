// Jarak edit untuk pencarian tahan typo (PRD 5.2 FR-AI-02). Fungsi MURNI.

/**
 * Jarak Damerau-Levenshtein varian OSA (optimal string alignment):
 * substitusi, sisip, hapus, dan tukar dua huruf bersebelahan masing-masing = 1.
 * Berhenti dini dan mengembalikan `max + 1` bila jaraknya pasti melebihi `max`.
 */
export function editDistance(a: string, b: string, max: number): number {
  const limit = Math.max(0, Math.floor(Number.isFinite(max) ? max : 0));
  const s = String(a ?? "");
  const t = String(b ?? "");
  if (s === t) return 0;
  if (Math.abs(s.length - t.length) > limit) return limit + 1;
  if (s.length === 0) return t.length <= limit ? t.length : limit + 1;
  if (t.length === 0) return s.length <= limit ? s.length : limit + 1;

  const n = t.length;
  let prev2 = new Array<number>(n + 1).fill(0);
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  let cur = new Array<number>(n + 1).fill(0);
  let prevRowMin = 0;

  for (let i = 1; i <= s.length; i++) {
    cur[0] = i;
    let rowMin = cur[0];
    for (let j = 1; j <= n; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && s[i - 1] === t[j - 2] && s[i - 2] === t[j - 1]) {
        v = Math.min(v, prev2[j - 2] + 1);
      }
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    // Baris berikutnya hanya bisa turun dari baris ini (+0) atau, lewat langkah
    // tukar, dari baris sebelumnya (+1). Bila keduanya > limit, hasil pasti > limit.
    if (Math.min(rowMin, prevRowMin + 1) > limit) return limit + 1;
    prevRowMin = rowMin;
    [prev2, prev, cur] = [prev, cur, prev2];
  }
  const d = prev[n];
  return d <= limit ? d : limit + 1;
}

/** Batas kesalahan per panjang kata/frasa: <5 → 0; 5–9 → 1; 10–14 → 2; ≥15 → 3. */
export function fuzzyThreshold(length: number): number {
  if (!Number.isFinite(length) || length < 5) return 0;
  if (length <= 9) return 1;
  if (length <= 14) return 2;
  return 3;
}
