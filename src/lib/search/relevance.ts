// Skor relevansi kata kunci (PRD 5.2 FR-AI-02, FR-AI-05). Fungsi MURNI.

export type RelevanceFields = {
  titleId: string;
  titleEn: string;
  summaryId: string;
  summaryEn: string;
};

/** Kata kunci dari residual: huruf kecil, unik, minimal 2 huruf. */
export function keywordTokens(residual: string): string[] {
  const words = String(residual ?? "")
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length >= 2);
  return Array.from(new Set(words));
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasWholeWord(haystack: string, word: string): boolean {
  return new RegExp(`(?:^|[^\\p{L}\\p{N}])${escapeRegExp(word)}(?:$|[^\\p{L}\\p{N}])`, "u").test(
    haystack,
  );
}

/**
 * Per kata: kata utuh di judul = 3, potongan di judul = 2, di ringkasan = 1
 * (ambil yang tertinggi). Skor = round(100 * jumlah / (3 * jumlah kata)), 0..100.
 */
export function scoreRelevance(tokens: string[], item: RelevanceFields): number {
  const words = tokens.filter((t) => typeof t === "string" && t.length > 0).map((t) => t.toLowerCase());
  if (words.length === 0) return 0;
  const title = `${item.titleId ?? ""} ${item.titleEn ?? ""}`.toLowerCase();
  const summary = `${item.summaryId ?? ""} ${item.summaryEn ?? ""}`.toLowerCase();

  let points = 0;
  for (const w of words) {
    if (title.includes(w)) points += hasWholeWord(title, w) ? 3 : 2;
    else if (summary.includes(w)) points += 1;
  }
  const score = Math.round((100 * points) / (3 * words.length));
  return Math.min(100, Math.max(0, score));
}
