// Kamus pencarian dari database + sinonim + kosakata peluang (dipakai parseSearchQuery).
import { getKecamatan, getSektor, getTerbit } from "@/lib/data/publik";
import type { SearchDictionary } from "./parse-query";
import { SECTOR_SYNONYMS } from "./synonyms";

/** Batas jumlah kata kosakata (pengaman memori & waktu koreksi kata kunci). */
const MAX_VOCABULARY = 5000;
const MIN_WORD_LENGTH = 4;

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

let terakhir: { terbit: object; sektor: object; kecamatan: object; kamus: SearchDictionary } | null =
  null;

/** Disusun ulang hanya bila data publiknya berganti. */
export async function getSearchDictionary(): Promise<SearchDictionary> {
  const [terbit, sektor, kecamatan] = await Promise.all([getTerbit(), getSektor(), getKecamatan()]);
  if (
    terakhir?.terbit === terbit &&
    terakhir.sektor === sektor &&
    terakhir.kecamatan === kecamatan
  ) {
    return terakhir.kamus;
  }
  const kamus: SearchDictionary = {
    sectors: [...sektor]
      .sort((a, b) => a.id - b.id)
      .map((s) => ({
        slug: s.slug,
        names: uniq([s.nameId, s.nameEn, s.slug, ...(SECTOR_SYNONYMS[s.slug] ?? [])]),
      })),
    districts: [...kecamatan]
      .sort((a, b) => a.id - b.id)
      .map((d) => ({ slug: d.slug, names: uniq([d.name, d.slug]) })),
    vocabulary: buildVocabulary(
      terbit.flatMap((o) => [o.titleId, o.titleEn, o.summaryId, o.summaryEn]),
    ),
  };
  terakhir = { terbit, sektor, kecamatan, kamus };
  return kamus;
}
