// Kamus pencarian dari database + sinonim (dipakai parseSearchQuery).
// Di-cache di memori modul selama 5 menit.
import { prisma } from "@/lib/prisma";
import type { SearchDictionary } from "./parse-query";
import { SECTOR_SYNONYMS } from "./synonyms";

const TTL_MS = 5 * 60 * 1000;

let cache: { value: SearchDictionary; expiresAt: number } | null = null;
let inflight: Promise<SearchDictionary> | null = null;

function uniq(names: string[]): string[] {
  return Array.from(new Set(names.map((n) => n.trim()).filter(Boolean)));
}

async function load(): Promise<SearchDictionary> {
  const [sectors, districts] = await Promise.all([
    prisma.sector.findMany({ select: { slug: true, nameId: true, nameEn: true } }),
    prisma.district.findMany({ select: { slug: true, name: true } }),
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
