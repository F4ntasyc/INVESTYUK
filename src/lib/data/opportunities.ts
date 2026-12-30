// Akses data peluang untuk halaman publik. Hanya status PUBLISHED.
// Hasil sudah berupa data siap tampil (BigInt/Decimal diformat ke string/number),
// sehingga aman dikirim ke Client Component.
//
// Halaman yang memanggil fungsi di sini WAJIB memanggil `await connection()`
// (next/server) lebih dulu agar dirender saat request, bukan saat build.
import { cache } from "react";
import type { Locale } from "@/i18n/routing";
import { CUKUP_HASIL_KATA, cariDekat } from "@/lib/ai/hasil-dekat";
import {
  getKecamatan,
  getKelompokAktif,
  getSektor,
  getTerbit,
  getVektorTerbit,
  PUBLISHED,
  type OpportunityWithCard,
} from "@/lib/data/publik";
import { formatRupiah, formatRupiahPendek } from "@/lib/format";
import { rapikan } from "@/lib/peluang/saring";
import { prisma } from "@/lib/prisma";
import {
  scoreOpportunities,
  type BudgetPreset,
  type RecommendPriority,
  type ScorableOpportunity,
} from "@/lib/recommend/score";
import { faktaUtama, tandaPilihan } from "@/lib/recommend/tanda";
import { getSearchDictionary } from "@/lib/search/dictionary";
import { applyIgnore, type KeyedDetectedToken } from "@/lib/search/apply-ignore";
import { parseSearchQuery, type Correction, type SearchDictionary } from "@/lib/search/parse-query";
import { keywordTokens, scoreRelevance } from "@/lib/search/relevance";
import { toSectorColor, type SectorColor } from "@/lib/sector-colors";

export type OpportunityCardData = {
  id: number;
  slug: string;
  title: string;
  sectorSlug: string;
  sectorName: string;
  sectorColor: SectorColor;
  sectorIcon: string | null;
  districtSlug: string;
  districtName: string;
  /** Nilai investasi lengkap: "Rp4.800.000.000". */
  value: string;
  /** Nilai investasi pendek: "Rp4,8 miliar". */
  valueShort: string;
  estRoiPercent: number;
  paybackYears: number;
  imageSrc: string;
  imageAlt: string;
  clusterLabel: string | null;
  /** Skor relevansi kata kunci 0..100 (FR-AI-05); hanya ada saat pencarian kata kunci aktif. */
  relevance?: number;
};

export type OpportunityMarkerData = {
  id: number;
  slug: string;
  title: string;
  lat: number;
  lng: number;
  sector: string;
  value: string;
};

export type OpportunitySort = "relevan" | "terbaru" | "nilai-asc" | "nilai-desc" | "roi-desc";

/** Kontrak titik masuk pencarian peluang. */
export type OpportunitySearchParams = {
  q?: string;
  sectors?: string[];
  districts?: string[];
  budget?: BudgetPreset;
  minJuta?: number;
  maxJuta?: number;
  clusterId?: number;
  sort?: OpportunitySort;
  page?: number;
  pageSize?: number;
  includeMarkers?: boolean;
  /** true = sertakan slug kecamatan dari SEMUA peluang yang cocok, bukan hanya halaman ini. */
  includeDistricts?: boolean;
  /** Kunci token terdeteksi yang diabaikan pengguna: "sektor:<slug>", "kecamatan:<slug>", "min", "maks". */
  ignore?: string[];
  /** true = cari persis seperti yang diketik, tanpa koreksi typo (FR-AI-02). */
  exact?: boolean;
  /**
   * true = boleh menambah "hasil dekat" dari kemiripan makna (FR-AI-03) bila hasil kata sedikit.
   * Hanya dikirim halaman /peluang; pencarian sambil mengetik tidak menunggu model.
   */
  semantic?: boolean;
};

export type OpportunitySearchResult = {
  /** Hasil pencarian kata dan filter; `total`, `markers`, dan paginasi hanya menghitung ini. */
  items: OpportunityCardData[];
  /** Hasil dekat, termirip dulu; tidak pernah mengulang isi `items`. */
  nearby: OpportunityCardData[];
  /** "hybrid" bila kemiripan makna ikut dibandingkan. */
  method: SearchMethod;
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  markers: OpportunityMarkerData[];
  /** Hanya ada bila `includeDistricts`. */
  districtSlugs?: string[];
  /** Hasil penguraian kueri (FR-AI-01); hanya ada bila `q` tidak kosong. */
  search?: {
    detected: KeyedDetectedToken[];
    residual: string;
    relaxed: boolean;
    /** Koreksi typo yang diterapkan; hanya ada bila tidak kosong. */
    corrections?: Correction[];
    /** true bila koreksi typo dimatikan (pencarian persis). */
    exact?: boolean;
  };
};

/** Nilai kolom SearchLog.method. */
export type SearchMethod = "hybrid" | "fallback";

const JUTA = BigInt(1_000_000);
const MILIAR = BigInt(1_000_000_000);
const MODAL_BESAR = BigInt(25) * MILIAR;

export function toCard(o: OpportunityWithCard, locale: Locale): OpportunityCardData {
  const en = locale === "en";
  const image = o.images[0];
  return {
    id: o.id,
    slug: o.slug,
    title: en ? o.titleEn : o.titleId,
    sectorSlug: o.sector.slug,
    sectorName: en ? o.sector.nameEn : o.sector.nameId,
    sectorColor: toSectorColor(o.sector.color),
    sectorIcon: o.sector.icon,
    districtSlug: o.district.slug,
    districtName: o.district.name,
    value: formatRupiah(o.investmentValue, locale),
    valueShort: formatRupiahPendek(o.investmentValue, locale),
    estRoiPercent: Number(o.estRoiPercent),
    paybackYears: Number(o.paybackYears),
    imageSrc: o.coverImageUrl ?? image?.url ?? "/images/hero.svg",
    imageAlt: (en ? image?.altEn : image?.altId) ?? (en ? o.titleEn : o.titleId),
    clusterLabel: o.cluster ? (en ? o.cluster.labelEn : o.cluster.labelId) : null,
  };
}

function toScorable(o: OpportunityWithCard, locale: Locale): ScorableOpportunity {
  const en = locale === "en";
  return {
    id: o.id,
    slug: o.slug,
    sectorSlug: o.sector.slug,
    sectorName: en ? o.sector.nameEn : o.sector.nameId,
    districtSlug: o.district.slug,
    districtName: o.district.name,
    investmentValue: o.investmentValue,
    estRoiPercent: Number(o.estRoiPercent),
    paybackYears: Number(o.paybackYears),
    landAreaHa: o.landAreaHa ? Number(o.landAreaHa) : null,
    jobsEstimate: o.jobsEstimate,
    featured: o.featured,
  };
}

export async function getHomeStats() {
  const [opportunities, sectors, districts, inquiries] = await Promise.all([
    prisma.opportunity.count({ where: PUBLISHED }),
    prisma.sector.count(),
    prisma.district.count(),
    prisma.inquiry.count(),
  ]);
  return { opportunities, sectors, districts, inquiries };
}

const bandingkan = <T extends bigint | number>(a: T, b: T) => (a < b ? -1 : a > b ? 1 : 0);

/** Kunci terakhir selalu id, supaya urutannya tetap. */
function pembanding(sort: OpportunitySort): (a: OpportunityWithCard, b: OpportunityWithCard) => number {
  const terbitDulu = (a: OpportunityWithCard, b: OpportunityWithCard) =>
    bandingkan(b.publishedAt?.getTime() ?? 0, a.publishedAt?.getTime() ?? 0);
  switch (sort) {
    case "terbaru":
      return (a, b) => terbitDulu(a, b) || b.id - a.id;
    case "nilai-asc":
      return (a, b) => bandingkan(a.investmentValue, b.investmentValue) || a.id - b.id;
    case "nilai-desc":
      return (a, b) => bandingkan(b.investmentValue, a.investmentValue) || a.id - b.id;
    case "roi-desc":
      return (a, b) => Number(b.estRoiPercent) - Number(a.estRoiPercent) || a.id - b.id;
    default:
      return (a, b) => bandingkan(+!!b.featured, +!!a.featured) || terbitDulu(a, b) || a.id - b.id;
  }
}

/** Judul dan ringkasan dua bahasa lewat `rapikan`; dihitung sekali per peluang yang tersimpan. */
const teksRapi = new WeakMap<OpportunityWithCard, string>();
export function kataPeluang(o: OpportunityWithCard): string {
  let teks = teksRapi.get(o);
  if (teks === undefined) {
    teks = rapikan([o.titleId, o.titleEn, o.summaryId, o.summaryEn].join("\n"));
    teksRapi.set(o, teks);
  }
  return teks;
}

/** Kalimat yang sama diurai sekali per permintaan. */
export const uraiKueri = cache((q: string, kamus: SearchDictionary, persis: boolean) =>
  parseSearchQuery(q, kamus, { fuzzy: !persis }),
);

/**
 * Titik masuk utama pencarian & filter peluang (FR-PUB-04, FR-PUB-05).
 * Pencarian kata selalu jalan lebih dulu; kemiripan makna hanya menambah hasil dekat bila hasil
 * katanya sedikit (FR-AI-04). Filter adalah syarat mutlak untuk keduanya.
 */
export async function queryOpportunities(
  locale: Locale,
  params: OpportunitySearchParams = {},
): Promise<OpportunitySearchResult> {
  const q = (params.q ?? "").trim().slice(0, 100);
  const explicitSectors = (params.sectors ?? []).filter(Boolean);
  const explicitDistricts = (params.districts ?? []).filter(Boolean);
  const sort: OpportunitySort = params.sort ?? "relevan";
  const pageSize = Math.min(Math.max(params.pageSize ?? 12, 1), 48);
  const requestedPage = Math.max(params.page ?? 1, 1);

  // Urai kueri bahasa alami → filter (FR-AI-01). Parameter eksplisit menang
  // untuk batas nilai; sektor/kecamatan digabung.
  // Token yang dihapus pengguna (parameter "abaikan") dibuang lebih dulu.
  const parsed = q
    ? applyIgnore(
        uraiKueri(q, await getSearchDictionary(), !!params.exact),
        params.ignore ?? [],
      )
    : null;
  const residual = parsed?.residual ?? "";
  const sectors = Array.from(new Set([...explicitSectors, ...(parsed?.sectors ?? [])]));
  const districts = Array.from(new Set([...explicitDistricts, ...(parsed?.districts ?? [])]));
  const minJuta = isJuta(params.minJuta) ? params.minJuta : parsed?.minJuta;
  const maxJuta = isJuta(params.maxJuta) ? params.maxJuta : parsed?.maxJuta;

  // Filter adalah syarat mutlak, dihitung di memori dari peluang terbit yang dipakai bersama.
  const bawah =
    isJuta(minJuta) ? jutaToRupiah(minJuta) : params.budget === "menengah" ? MILIAR : undefined;
  const atas =
    isJuta(maxJuta) ? jutaToRupiah(maxJuta) : params.budget === "menengah" ? MODAL_BESAR : undefined;
  const lolosFilter = (o: OpportunityWithCard) =>
    (sectors.length === 0 || sectors.includes(o.sector.slug)) &&
    (districts.length === 0 || districts.includes(o.district.slug)) &&
    (!params.clusterId || !Number.isInteger(params.clusterId) || o.clusterId === params.clusterId) &&
    (params.budget !== "kecil" || o.investmentValue < MILIAR) &&
    (params.budget !== "besar" || o.investmentValue > MODAL_BESAR) &&
    (bawah === undefined || o.investmentValue >= bawah) &&
    (atas === undefined || o.investmentValue <= atas);

  // Kata kunci = sisa kata (residual), dicocokkan PER KATA: peluang lolos bila
  // memuat salah satu kata di judul/ringkasan (id atau en).
  const keywords = keywordTokens(residual);
  const kataRapi = keywords.map(rapikan);
  const memuatKata = (o: OpportunityWithCard) => kataRapi.some((k) => kataPeluang(o).includes(k));

  const tersaring = (await getTerbit()).filter(lolosFilter).sort(pembanding(sort));
  let cocok = keywords.length > 0 ? tersaring.filter(memuatKata) : tersaring;
  if (keywords.length > 0 && sort === "relevan") {
    // Skor dulu, lalu urutan bawaan (sort JS stabil).
    cocok = cocok
      .map((o) => ({ o, score: scoreRelevance(keywords, o) }))
      .sort((a, b) => b.score - a.score)
      .map(({ o }) => o);
  }

  // Hasil kata sedikit → cari yang maknanya dekat di antara peluang yang lolos filter dan belum
  // ketemu. Null = tidak dijalankan, gagal, atau terlalu lama; halaman tetap seperti biasa.
  const dekat =
    params.semantic &&
    keywords.length > 0 &&
    !params.exact &&
    requestedPage === 1 &&
    cocok.length < CUKUP_HASIL_KATA
      ? await cariDekat(residual, async () => {
          const vektor = await getVektorTerbit();
          return tersaring.flatMap((item) => {
            const vector = memuatKata(item) ? undefined : vektor.get(item.id);
            return vector ? [{ item, vector }] : [];
          });
        })
      : null;
  const nearby = dekat?.map(({ item }) => item) ?? [];

  // Relaksasi: ada kata kunci tetapi tanpa hasil → ulangi tanpa filter kata kunci
  // saja (sektor/kecamatan/nilai tetap berlaku), tanpa skor relevansi.
  const relaxed = keywords.length > 0 && cocok.length === 0 && nearby.length === 0;
  if (relaxed) cocok = tersaring;

  const total = cocok.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requestedPage, totalPages);
  const pageRows = cocok.slice((page - 1) * pageSize, page * pageSize);
  const markerRows = params.includeMarkers ? cocok : [];

  const showRelevance = keywords.length > 0 && !relaxed;

  const en = locale === "en";
  return {
    items: pageRows.map((o) =>
      showRelevance
        ? { ...toCard(o, locale), relevance: scoreRelevance(keywords, o) }
        : toCard(o, locale),
    ),
    nearby: nearby.map((o) => toCard(o, locale)),
    method: dekat ? "hybrid" : "fallback",
    total,
    page,
    pageSize,
    totalPages,
    markers: markerRows.map((m) => ({
      id: m.id,
      slug: m.slug,
      title: en ? m.titleEn : m.titleId,
      lat: Number(m.latitude),
      lng: Number(m.longitude),
      sector: en ? m.sector.nameEn : m.sector.nameId,
      value: formatRupiah(m.investmentValue, locale),
    })),
    ...(params.includeDistricts
      ? { districtSlugs: [...new Set(cocok.map((o) => o.district.slug))] }
      : {}),
    ...(parsed
      ? {
          search: {
            detected: parsed.detected,
            residual,
            relaxed,
            ...(parsed.corrections ? { corrections: parsed.corrections } : {}),
            ...(params.exact ? { exact: true } : {}),
          },
        }
      : {}),
  };
}

function isJuta(n: number | undefined): n is number {
  return typeof n === "number" && Number.isFinite(n) && n >= 0;
}

/** Juta → rupiah (BigInt); mendukung pecahan seperti 1,5 juta. */
function jutaToRupiah(juta: number): bigint {
  return BigInt(Math.round(juta * 1_000)) * (JUTA / BigInt(1_000));
}

/** Wrapper kompatibel untuk pemanggil sederhana. */
export async function searchOpportunities(locale: Locale, query: string) {
  const res = await queryOpportunities(locale, { q: query, pageSize: 48 });
  return res.items;
}

export async function getRecommendOptions(locale: Locale) {
  const [sectors, districts, kelompok] = await Promise.all([
    getSektor(),
    getKecamatan(),
    getKelompokAktif(),
  ]);
  const en = locale === "en";
  return {
    sectors: sectors.map((s) => ({
      value: s.slug,
      label: en ? s.nameEn : s.nameId,
    })),
    districts: districts.map((d) => ({ value: d.slug, label: d.name })),
    clusters: kelompok.map((c) => ({ id: c.id, label: en ? c.labelEn : c.labelId })),
  };
}

export type BudgetRange = BudgetPreset;

/** Rekomendasi rule-based berbobot (PRD 5.2 FR-AI-07). */
export async function recommendOpportunities(
  locale: Locale,
  filters: {
    sector?: string;
    sectors?: string[];
    district?: string;
    districts?: string[];
    budget?: BudgetRange;
    priority?: RecommendPriority;
    limit?: number;
  },
) {
  const rows = await getTerbit();
  const scorable = rows.map((o) => ({ raw: o, item: toScorable(o, locale) }));
  const byId = new Map(scorable.map((s) => [s.item.id, s.raw]));

  const sectors = filters.sectors?.length
    ? filters.sectors
    : filters.sector
      ? [filters.sector]
      : [];
  const districts = filters.districts?.length
    ? filters.districts
    : filters.district
      ? [filters.district]
      : [];

  const pilihan = {
    sectors,
    districts,
    budget: filters.budget,
    priority: filters.priority,
  };
  const results = scoreOpportunities(
    scorable.map((s) => s.item),
    pilihan,
    locale,
    filters.limit ?? 3,
  );

  return results.map((r) => ({
    card: toCard(byId.get(r.item.id)!, locale),
    featured: r.item.featured,
    scorePercent: r.scorePercent,
    reason: r.reason,
    rincian: r.rincian,
    tanda: tandaPilihan(pilihan, r.item),
    fakta: faktaUtama(filters.priority, r.item),
  }));
}
