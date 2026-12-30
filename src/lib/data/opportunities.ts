// Akses data peluang untuk halaman publik. Hanya status PUBLISHED.
// Hasil sudah berupa data siap tampil (BigInt/Decimal diformat ke string/number),
// sehingga aman dikirim ke Client Component.
//
// Halaman yang memanggil fungsi di sini WAJIB memanggil `await connection()`
// (next/server) lebih dulu agar dirender saat request, bukan saat build.
import type { Prisma } from "@/generated/prisma/client";
import type { Locale } from "@/i18n/routing";
import { embedText } from "@/lib/ai/embedding";
import { currentEmbedding } from "@/lib/ai/opportunity-embeddings";
import { filterSemanticMatches, hasExactPhrase, rankSemantic } from "@/lib/ai/semantic-search";
import { formatRupiah } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import {
  scoreOpportunities,
  type BudgetPreset,
  type RecommendPriority,
  type ScorableOpportunity,
} from "@/lib/recommend/score";
import { toSectorColor, type SectorColor } from "@/lib/sector-colors";

export type OpportunityCardData = {
  id: number;
  slug: string;
  title: string;
  sectorName: string;
  sectorColor: SectorColor;
  districtName: string;
  value: string;
  imageSrc: string;
  imageAlt: string;
  clusterLabel: string | null;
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

export type OpportunityCompareData = OpportunityCardData & {
  investmentValueNum: number;
  estRoiPercent: number;
  paybackYears: number;
  landAreaHa: number | null;
  jobsEstimate: number | null;
};

export type OpportunitySort = "relevan" | "terbaru" | "nilai-asc" | "nilai-desc";

/**
 * Kontrak titik masuk pencarian peluang.
 * AI Engineer dapat mengganti implementasi isi `queryOpportunities` dengan
 * parser kueri + fuzzy + semantic hybrid search tanpa mengubah pemanggil UI.
 */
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
};

export type OpportunitySearchResult = {
  items: OpportunityCardData[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  markers: OpportunityMarkerData[];
};

const cardInclude = {
  sector: true,
  district: true,
  cluster: true,
  images: { orderBy: { sortOrder: "asc" }, take: 1 },
} satisfies Prisma.OpportunityInclude;

type OpportunityWithCard = Prisma.OpportunityGetPayload<{
  include: typeof cardInclude;
}>;

const PUBLISHED = { status: "PUBLISHED" } as const;
const JUTA = BigInt(1_000_000);
const MILIAR = BigInt(1_000_000_000);

const budgetWhere: Record<BudgetPreset, Prisma.BigIntFilter> = {
  kecil: { lt: MILIAR },
  menengah: { gte: MILIAR, lte: BigInt(25) * MILIAR },
  besar: { gt: BigInt(25) * MILIAR },
};

function toCard(o: OpportunityWithCard, locale: Locale): OpportunityCardData {
  const en = locale === "en";
  const image = o.images[0];
  return {
    id: o.id,
    slug: o.slug,
    title: en ? o.titleEn : o.titleId,
    sectorName: en ? o.sector.nameEn : o.sector.nameId,
    sectorColor: toSectorColor(o.sector.color),
    districtName: o.district.name,
    value: formatRupiah(o.investmentValue, locale),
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

export async function getFeaturedOpportunities(locale: Locale) {
  const rows = await prisma.opportunity.findMany({
    where: { ...PUBLISHED, featured: true },
    include: cardInclude,
    orderBy: { publishedAt: "asc" },
    take: 3,
  });
  return rows.map((o) => toCard(o, locale));
}

function buildOrderBy(
  sort: OpportunitySort,
): Prisma.OpportunityOrderByWithRelationInput[] {
  switch (sort) {
    case "terbaru":
      return [{ publishedAt: "desc" }, { id: "desc" }];
    case "nilai-asc":
      return [{ investmentValue: "asc" }, { id: "asc" }];
    case "nilai-desc":
      return [{ investmentValue: "desc" }, { id: "asc" }];
    default:
      return [{ featured: "desc" }, { publishedAt: "desc" }, { id: "asc" }];
  }
}

/**
 * Titik masuk utama pencarian & filter peluang (FR-PUB-04, FR-PUB-05).
 * Saat fitur Smart Search / Hybrid AI selesai, cukup ganti logika ranking di sini.
 */
export async function queryOpportunities(
  locale: Locale,
  params: OpportunitySearchParams = {},
): Promise<OpportunitySearchResult> {
  const q = (params.q ?? "").trim().slice(0, 100);
  const sectors = (params.sectors ?? []).filter(Boolean);
  const districts = (params.districts ?? []).filter(Boolean);
  const sort: OpportunitySort = params.sort ?? "relevan";
  const pageSize = Math.min(Math.max(params.pageSize ?? 12, 1), 48);
  const requestedPage = Math.max(params.page ?? 1, 1);

  const andFilters: Prisma.OpportunityWhereInput[] = [PUBLISHED];

  if (sectors.length > 0) {
    andFilters.push({ sector: { slug: { in: sectors } } });
  }
  if (districts.length > 0) {
    andFilters.push({ district: { slug: { in: districts } } });
  }
  if (params.clusterId && Number.isInteger(params.clusterId)) {
    andFilters.push({ clusterId: params.clusterId });
  }

  const valueFilter: Prisma.BigIntFilter = {};
  if (params.budget) {
    Object.assign(valueFilter, budgetWhere[params.budget]);
  }
  if (typeof params.minJuta === "number" && Number.isFinite(params.minJuta) && params.minJuta >= 0) {
    valueFilter.gte = BigInt(Math.round(params.minJuta)) * JUTA;
  }
  if (typeof params.maxJuta === "number" && Number.isFinite(params.maxJuta) && params.maxJuta >= 0) {
    valueFilter.lte = BigInt(Math.round(params.maxJuta)) * JUTA;
  }
  if (Object.keys(valueFilter).length > 0) {
    andFilters.push({ investmentValue: valueFilter });
  }

  const where: Prisma.OpportunityWhereInput = { AND: andFilters };

  if (q) {
    const candidates = await prisma.opportunity.findMany({
      where,
      include: cardInclude,
      orderBy: buildOrderBy(sort),
    });
    const vectors = candidates.map((item) => ({ item, vector: currentEmbedding(item) }));
    if (vectors.every((entry) => entry.vector !== null)) {
      try {
        const queryVector = candidates.length ? await embedText(q, "query") : [];
        const scored = rankSemantic(queryVector, vectors.map(({ item, vector }) => ({
          item, vector: vector!,
        })));
        const semanticIds = new Set(filterSemanticMatches(scored).map(({ item }) => item.id));
        const ranked = scored.filter(({ item }) => semanticIds.has(item.id) || hasExactPhrase(q, [
          item.titleId, item.titleEn, item.summaryId, item.summaryEn, item.descriptionId, item.descriptionEn,
        ]));
        const matchedIds = new Set(ranked.map(({ item }) => item.id));
        const matches = sort === "relevan"
          ? ranked.map(({ item }) => item)
          : candidates.filter((item) => matchedIds.has(item.id));
        const total = matches.length;
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        const page = Math.min(requestedPage, totalPages);
        const en = locale === "en";
        return {
          items: matches.slice((page - 1) * pageSize, page * pageSize).map((o) => toCard(o, locale)),
          total, page, pageSize, totalPages,
          markers: params.includeMarkers ? matches.slice(0, 200).map((m) => ({
            id: m.id, slug: m.slug, title: en ? m.titleEn : m.titleId,
            lat: Number(m.latitude), lng: Number(m.longitude),
            sector: en ? m.sector.nameEn : m.sector.nameId,
            value: formatRupiah(m.investmentValue, locale),
          })) : [],
        };
      } catch (error) {
        console.warn("[semantic] Model tidak tersedia, memakai pencarian kata kunci:", error);
      }
    }
    andFilters.push({
      OR: [
        { titleId: { contains: q } },
        { titleEn: { contains: q } },
        { summaryId: { contains: q } },
        { summaryEn: { contains: q } },
      ],
    });
  }

  const total = await prisma.opportunity.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requestedPage, totalPages);

  const [rows, markerRows] = await Promise.all([
    prisma.opportunity.findMany({
      where,
      include: cardInclude,
      orderBy: buildOrderBy(sort),
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    params.includeMarkers
      ? prisma.opportunity.findMany({
          where,
          select: {
            id: true,
            slug: true,
            titleId: true,
            titleEn: true,
            latitude: true,
            longitude: true,
            investmentValue: true,
            sector: { select: { nameId: true, nameEn: true } },
          },
          take: 200,
        })
      : Promise.resolve([]),
  ]);

  // Untuk sort relevan + ada query, naikkan kecocokan pada judul di atas ringkasan.
  let orderedRows = rows;
  if (q && sort === "relevan") {
    const ql = q.toLowerCase();
    orderedRows = [...rows].sort((a, b) => {
      const aTitle = `${a.titleId} ${a.titleEn}`.toLowerCase().includes(ql) ? 1 : 0;
      const bTitle = `${b.titleId} ${b.titleEn}`.toLowerCase().includes(ql) ? 1 : 0;
      return bTitle - aTitle;
    });
  }

  const en = locale === "en";
  return {
    items: orderedRows.map((o) => toCard(o, locale)),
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
  };
}

/** Wrapper kompatibel untuk pemanggil sederhana. */
export async function searchOpportunities(locale: Locale, query: string) {
  const res = await queryOpportunities(locale, { q: query, pageSize: 48 });
  return res.items;
}

export async function getRecommendOptions(locale: Locale) {
  const [sectors, districts, activeRun] = await Promise.all([
    prisma.sector.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.district.findMany({ orderBy: { name: "asc" } }),
    prisma.clusterRun.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      include: { clusters: { orderBy: { index: "asc" } } },
    }),
  ]);
  const en = locale === "en";
  return {
    sectors: sectors.map((s) => ({
      value: s.slug,
      label: en ? s.nameEn : s.nameId,
    })),
    districts: districts.map((d) => ({ value: d.slug, label: d.name })),
    clusters: activeRun
      ? activeRun.clusters.map((c) => ({
          id: c.id,
          label: en ? c.labelEn : c.labelId,
        }))
      : [],
  };
}

export async function getOpportunitiesByIds(
  locale: Locale,
  ids: number[],
): Promise<OpportunityCompareData[]> {
  const cleanIds = Array.from(new Set(ids.filter((n) => Number.isInteger(n) && n > 0))).slice(0, 3);
  if (cleanIds.length === 0) return [];

  const rows = await prisma.opportunity.findMany({
    where: { ...PUBLISHED, id: { in: cleanIds } },
    include: cardInclude,
  });
  const byId = new Map(rows.map((r) => [r.id, r]));
  return cleanIds
    .map((id) => byId.get(id))
    .filter((o): o is OpportunityWithCard => Boolean(o))
    .map((o) => ({
      ...toCard(o, locale),
      investmentValueNum: Number(o.investmentValue),
      estRoiPercent: Number(o.estRoiPercent),
      paybackYears: Number(o.paybackYears),
      landAreaHa: o.landAreaHa ? Number(o.landAreaHa) : null,
      jobsEstimate: o.jobsEstimate,
    }));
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
  const rows = await prisma.opportunity.findMany({
    where: PUBLISHED,
    include: cardInclude,
  });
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

  const results = scoreOpportunities(
    scorable.map((s) => s.item),
    {
      sectors,
      districts,
      budget: filters.budget,
      priority: filters.priority,
    },
    locale,
    filters.limit ?? 3,
  );

  return results.map((r) => ({
    card: toCard(byId.get(r.item.id)!, locale),
    featured: r.item.featured,
    scorePercent: r.scorePercent,
    reason: r.reason,
  }));
}
