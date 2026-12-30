export const MIN_SEMANTIC_SCORE = 0.825;
export const SEMANTIC_SCORE_MARGIN = 0.025;

export function filterSemanticMatches<T extends { score: number }>(ranked: T[]): T[] {
  const cutoff = Math.max(MIN_SEMANTIC_SCORE, (ranked[0]?.score ?? 0) - SEMANTIC_SCORE_MARGIN);
  return ranked.filter(({ score }) => score >= cutoff);
}

export function hasExactPhrase(query: string, texts: string[]): boolean {
  const words = (text: string) => text.normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+/gu)?.join(" ") ?? "";
  const phrase = words(query);
  return Boolean(phrase) && texts.some((text) => ` ${words(text)} `.includes(` ${phrase} `));
}

export function isVector(value: unknown): value is number[] {
  return Array.isArray(value) && value.length > 0 && value.every((n) => typeof n === "number" && Number.isFinite(n));
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] ** 2;
    normB += b[i] ** 2;
  }
  if (!normA || !normB) return 0;
  return Math.max(-1, Math.min(1, dot / (Math.sqrt(normA) * Math.sqrt(normB))));
}

export function rankSemantic<T extends { id: number }>(
  query: number[],
  items: { item: T; vector: number[] }[],
): { item: T; score: number }[] {
  return items
    .map(({ item, vector }) => ({ item, score: cosineSimilarity(query, vector) }))
    .sort((a, b) => b.score - a.score || a.item.id - b.item.id);
}
