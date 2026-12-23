// Kamus pencarian dari database + sinonim + kosakata peluang (dipakai parseSearchQuery).
// Di-cache di memori modul selama 5 menit.
import { prisma } from "@/lib/prisma";
import type { SearchDictionary } from "./parse-query";
import { SECTOR_SYNONYMS } from "./synonyms";

const TTL_MS = 5 * 60 * 1000;
/** Batas jumlah kata kosakata (pengaman memori & waktu koreksi kata kunci). */
const MAX_VOCABULARY = 5000;
const MIN_WORD_LENGTH = 4;

let cache: { value: SearchDictionary; expiresAt: number } | null = null;
let inflight: Promise<SearchDictionary> | null = null;

function uniq(names: string[]): string[] {
  return Array.from(new Set(names.map((n) => n.trim()).filter(Boolean)));
}

/** Kata dari judul/ringkasan: huruf saja, huruf kecil, tanpa diakritik, ≥ 4 huruf, unik. */
export function buildVocabulary(texts: string[], limit = MAX_VOCABULARY): string[] {
  const words = new Set<string>();
  for (const text of texts) {
    const normalized = String(text ?? "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    for (const w of normalized.match(/[a-z]+/g) ?? []) {
      if (w.length < MIN_WORD_LENGTH) continue;
      words.add(w);
      if (words.size >= limit) return Array.from(words);
    }
  }
  return Array.from(words);
}

async function load(): Promise<SearchDictionary> {
  const [sectors, districts, opportunities] = await Promise.all([
    prisma.sector.findMany({ select: { slug: true, nameId: true, nameEn: true } }),
    prisma.district.findMany({ select: { slug: true, name: true } }),
    prisma.opportunity.findMany({
      where: { status: "PUBLISHED" },
      select: { titleId: true, titleEn: true, summaryId: true, summaryEn: true },
    }),
  ]);
  return {
    sectors: sectors.map((s) => ({
      slug: s.slug,
      names: uniq([s.nameId, s.nameEn, s.slug, ...(SECTOR_SYNONYMS[s.slug] ?? [])]),
    })),
    districts: districts.map((d) => ({
      slug: d.slug,
      names: uniq([d.name, d.slug]),
    })),
    vocabulary: buildVocabulary(
      opportunities.flatMap((o) => [o.titleId, o.titleEn, o.summaryId, o.summaryEn]),
    ),
  };
}

export async function getSearchDictionary(): Promise<SearchDictionary> {
  const now = Date.now();
  if (cache && cache.expiresAt > now) return cache.value;
  if (!inflight) {
    inflight = load()
      .then((value) => {
        cache = { value, expiresAt: Date.now() + TTL_MS };
        return value;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}
