import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { Locale } from "@/i18n/routing";
import type { OpportunityCardData } from "@/lib/data/opportunities";
import { formatRupiah, formatRupiahPendek } from "@/lib/format";
import { estimateReadingMinutes } from "@/lib/markdown";
import { prisma } from "@/lib/prisma";
import { rankSimilarOpportunities, type ScorableOpportunity } from "@/lib/recommend/score";
import { toSectorColor } from "@/lib/sector-colors";

const cardInclude = {
  sector: true,
  district: true,
  cluster: true,
  images: { orderBy: { sortOrder: "asc" }, take: 1 },
} satisfies Prisma.OpportunityInclude;

type WithCard = Prisma.OpportunityGetPayload<{ include: typeof cardInclude }>;

function toCard(o: WithCard, locale: Locale): OpportunityCardData {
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

function toScorable(o: WithCard, locale: Locale): ScorableOpportunity {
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

export async function getOpportunityDetail(
  locale: Locale,
  slug: string,
  userId?: string | null,
) {
  const o = await prisma.opportunity.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: {
      sector: { include: { agency: true } },
      district: true,
      cluster: true,
      images: { orderBy: { sortOrder: "asc" } },
      requirements: { orderBy: { sortOrder: "asc" } },
    },
  });
  if (!o) return null;

  const [candidates, savedRow] = await Promise.all([
    prisma.opportunity.findMany({
      where: { status: "PUBLISHED", id: { not: o.id } },
      include: cardInclude,
    }),
    userId
      ? prisma.savedOpportunity.findUnique({
          where: { userId_opportunityId: { userId, opportunityId: o.id } },
          select: { opportunityId: true },
        })
      : Promise.resolve(null),
  ]);

  const en = locale === "en";
  const targetScorable: ScorableOpportunity = {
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

  const candById = new Map(candidates.map((c) => [c.id, c]));
  const similar = rankSimilarOpportunities(
    targetScorable,
    candidates.map((c) => toScorable(c, locale)),
    3,
  ).map((s) => toCard(candById.get(s.id)!, locale));

  const images =
    o.images.length > 0
      ? o.images.map((img) => ({
          id: img.id,
          url: img.url,
          alt: (en ? img.altEn : img.altId) ?? (en ? o.titleEn : o.titleId),
        }))
      : [
          {
            id: 0,
            url: o.coverImageUrl ?? "/images/hero.svg",
            alt: en ? o.titleEn : o.titleId,
          },
        ];

  return {
    id: o.id,
    slug: o.slug,
    title: en ? o.titleEn : o.titleId,
    summary: en ? o.summaryEn : o.summaryId,
    description: en ? o.descriptionEn : o.descriptionId,
    sector: {
      slug: o.sector.slug,
      name: en ? o.sector.nameEn : o.sector.nameId,
      color: toSectorColor(o.sector.color),
      icon: o.sector.icon,
    },
    agency: {
      name: en ? o.sector.agency.nameEn : o.sector.agency.nameId,
      email: o.sector.agency.email,
      phone: o.sector.agency.phone,
    },
    district: {
      name: o.district.name,
      slug: o.district.slug,
    },
    address: o.address,
    latitude: Number(o.latitude),
    longitude: Number(o.longitude),
    value: formatRupiah(o.investmentValue, locale),
    estRoiPercent: Number(o.estRoiPercent),
    paybackYears: Number(o.paybackYears),
    landAreaHa: o.landAreaHa ? Number(o.landAreaHa) : null,
    jobsEstimate: o.jobsEstimate,
    clusterLabel: o.cluster ? (en ? o.cluster.labelEn : o.cluster.labelId) : null,
    images,
    requirements: o.requirements.map((r) => ({
      id: r.id,
      text: en ? r.textEn : r.textId,
    })),
    isSaved: Boolean(savedRow),
    similar,
  };
}

export async function getSectorsWithCounts(locale: Locale) {
  const rows = await prisma.sector.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      agency: true,
      _count: {
        select: { opportunities: { where: { status: "PUBLISHED" } } },
      },
    },
  });
  const en = locale === "en";
  return rows.map((s) => ({
    id: s.id,
    slug: s.slug,
    name: en ? s.nameEn : s.nameId,
    description: en ? s.descriptionEn : s.descriptionId,
    icon: s.icon,
    color: toSectorColor(s.color),
    agencyName: en ? s.agency.nameEn : s.agency.nameId,
    opportunityCount: s._count.opportunities,
  }));
}

export async function getSectorDetail(locale: Locale, slug: string) {
  const sector = await prisma.sector.findUnique({
    where: { slug },
    include: {
      agency: true,
      opportunities: {
        where: { status: "PUBLISHED" },
        include: cardInclude,
        orderBy: [{ featured: "desc" }, { investmentValue: "asc" }],
      },
    },
  });
  if (!sector) return null;

  const en = locale === "en";
  return {
    id: sector.id,
    slug: sector.slug,
    name: en ? sector.nameEn : sector.nameId,
    description: en ? sector.descriptionEn : sector.descriptionId,
    icon: sector.icon,
    color: toSectorColor(sector.color),
    agency: {
      name: en ? sector.agency.nameEn : sector.agency.nameId,
      email: sector.agency.email,
      phone: sector.agency.phone,
    },
    opportunities: sector.opportunities.map((o) => toCard(o, locale)),
  };
}

export async function getProceduresData(locale: Locale) {
  const [steps, faqs] = await Promise.all([
    prisma.procedureStep.findMany({ orderBy: { stepOrder: "asc" } }),
    prisma.faq.findMany({ orderBy: { sortOrder: "asc" }, take: 4 }),
  ]);
  const en = locale === "en";
  return {
    steps: steps.map((s) => ({
      id: s.id,
      order: s.stepOrder,
      title: en ? s.titleEn : s.titleId,
      content: en ? s.contentEn : s.contentId,
    })),
    faqs: faqs.map((f) => ({
      id: f.id,
      question: en ? f.questionEn : f.questionId,
      answer: en ? f.answerEn : f.answerId,
    })),
  };
}

export async function getFaqs(locale: Locale) {
  const rows = await prisma.faq.findMany({ orderBy: { sortOrder: "asc" } });
  const en = locale === "en";
  return rows.map((f) => ({
    id: f.id,
    question: en ? f.questionEn : f.questionId,
    answer: en ? f.answerEn : f.answerId,
  }));
}

export async function getArticles(locale: Locale, category?: string) {
  const where: Prisma.ArticleWhereInput = {
    status: "PUBLISHED",
    ...(category ? { category } : {}),
  };
  const [rows, allCats] = await Promise.all([
    prisma.article.findMany({
      where,
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        slug: true,
        titleId: true,
        titleEn: true,
        excerptId: true,
        excerptEn: true,
        contentId: true,
        contentEn: true,
        category: true,
        coverImageUrl: true,
        publishedAt: true,
      },
    }),
    prisma.article.findMany({
      where: { status: "PUBLISHED", category: { not: null } },
      distinct: ["category"],
      select: { category: true },
    }),
  ]);
  const en = locale === "en";
  return {
    articles: rows.map((a) => ({
      id: a.id,
      slug: a.slug,
      title: en ? a.titleEn : a.titleId,
      excerpt: (en ? a.excerptEn : a.excerptId) ?? "",
      category: a.category,
      coverImageUrl: a.coverImageUrl,
      publishedAt: a.publishedAt?.toISOString() ?? null,
      readingMinutes: estimateReadingMinutes(en ? a.contentEn : a.contentId),
    })),
    categories: allCats.map((c) => c.category!).filter(Boolean),
  };
}

export async function getArticleDetail(locale: Locale, slug: string) {
  const a = await prisma.article.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: {
      id: true,
      slug: true,
      titleId: true,
      titleEn: true,
      excerptId: true,
      excerptEn: true,
      contentId: true,
      contentEn: true,
      category: true,
      coverImageUrl: true,
      publishedAt: true,
    },
  });
  if (!a) return null;

  const related = await prisma.article.findMany({
    where: {
      status: "PUBLISHED",
      id: { not: a.id },
      ...(a.category ? { category: a.category } : {}),
    },
    orderBy: { publishedAt: "desc" },
    take: 3,
    select: {
      id: true,
      slug: true,
      titleId: true,
      titleEn: true,
      category: true,
      publishedAt: true,
    },
  });

  const en = locale === "en";
  const content = en ? a.contentEn : a.contentId;
  return {
    id: a.id,
    slug: a.slug,
    title: en ? a.titleEn : a.titleId,
    excerpt: (en ? a.excerptEn : a.excerptId) ?? "",
    content,
    category: a.category,
    coverImageUrl: a.coverImageUrl,
    publishedAt: a.publishedAt?.toISOString() ?? null,
    readingMinutes: estimateReadingMinutes(content),
    related: related.map((r) => ({
      id: r.id,
      slug: r.slug,
      title: en ? r.titleEn : r.titleId,
      category: r.category,
      publishedAt: r.publishedAt?.toISOString() ?? null,
    })),
  };
}

export async function getPotensiData(locale: Locale) {
  const [opportunities, sectors, districts, inquiries] = await Promise.all([
    prisma.opportunity.count({ where: { status: "PUBLISHED" } }),
    getSectorsWithCounts(locale),
    prisma.district.count(),
    prisma.inquiry.count(),
  ]);
  return {
    stats: { opportunities, sectors: sectors.length, districts, inquiries },
    sectors,
  };
}
