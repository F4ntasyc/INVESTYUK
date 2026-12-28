import "server-only";
import type { Prisma, PublishStatus } from "@/generated/prisma/client";
import type { Locale } from "@/i18n/routing";
import type { SessionUser } from "@/lib/auth/session";
import { inquiryScope, opportunityScope } from "@/lib/data/dashboard-scope";
import { formatRupiah } from "@/lib/format";
import { maskEmail } from "@/lib/mask";
import { prisma } from "@/lib/prisma";

export async function getDashboardOverview(user: SessionUser, locale: Locale) {
  const oppWhere = opportunityScope(user);
  const inqWhere = inquiryScope(user);
  const since30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5, 1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [
    oppByStatus,
    inqByStatus,
    inq30,
    sectors,
    inquiriesForCharts,
    recentInquiries,
    searchLogs,
  ] = await Promise.all([
    prisma.opportunity.groupBy({
      by: ["status"],
      where: oppWhere,
      _count: { _all: true },
    }),
    prisma.inquiry.groupBy({
      by: ["status"],
      where: inqWhere,
      _count: { _all: true },
    }),
    prisma.inquiry.count({ where: { AND: [inqWhere, { createdAt: { gte: since30 } }] } }),
    prisma.sector.findMany({
      where: user.role === "DINAS" && user.agencyId ? { agencyId: user.agencyId } : {},
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        nameId: true,
        nameEn: true,
        _count: {
          select: { opportunities: { where: { status: "PUBLISHED" } } },
        },
      },
    }),
    prisma.inquiry.findMany({
      where: inqWhere,
      select: {
        createdAt: true,
        opportunity: { select: { sectorId: true } },
      },
    }),
    prisma.inquiry.findMany({
      where: inqWhere,
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        trackingCode: true,
        name: true,
        email: true,
        status: true,
        anonymizedAt: true,
        createdAt: true,
        opportunity: { select: { titleId: true, titleEn: true } },
      },
    }),
    prisma.searchLog.groupBy({
      by: ["queryText"],
      _count: { _all: true },
      orderBy: { _count: { queryText: "desc" } },
      take: 8,
    }),
  ]);

  const oppCount = (s: PublishStatus) =>
    oppByStatus.find((r) => r.status === s)?._count._all ?? 0;
  const inqCount = (s: string) =>
    inqByStatus.find((r) => r.status === s)?._count._all ?? 0;
  const totalInquiries = inqByStatus.reduce((acc, r) => acc + r._count._all, 0);

  const en = locale === "en";
  const inqBySectorMap = new Map<number, number>();
  for (const row of inquiriesForCharts) {
    if (row.opportunity?.sectorId) {
      inqBySectorMap.set(
        row.opportunity.sectorId,
        (inqBySectorMap.get(row.opportunity.sectorId) ?? 0) + 1,
      );
    }
  }

  // Tren 6 bulan terakhir
  const monthFmt = new Intl.DateTimeFormat(en ? "en-US" : "id-ID", { month: "short", year: "2-digit" });
  const trendMap = new Map<string, { label: string; count: number }>();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    trendMap.set(key, { label: monthFmt.format(d), count: 0 });
  }
  for (const row of inquiriesForCharts) {
    const d = row.createdAt;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const entry = trendMap.get(key);
    if (entry) entry.count += 1;
  }

  return {
    kpi: {
      published: oppCount("PUBLISHED"),
      draft: oppCount("DRAFT"),
      inquiryNew: inqCount("NEW"),
      inquiryOpen: inqCount("IN_PROGRESS"),
      inquiry30: inq30,
      inquiryTotal: totalInquiries,
    },
    charts: {
      inquiryBySector: sectors.map((s) => ({
        name: en ? s.nameEn : s.nameId,
        count: inqBySectorMap.get(s.id) ?? 0,
      })),
      oppBySector: sectors.map((s) => ({
        name: en ? s.nameEn : s.nameId,
        count: s._count.opportunities,
      })),
      trend: Array.from(trendMap.values()),
    },
    popularSearches: searchLogs.map((l) => ({
      query: l.queryText,
      count: l._count._all,
    })),
    recentInquiries: recentInquiries.map((inq) => ({
      id: inq.id,
      trackingCode: inq.trackingCode,
      name: inq.anonymizedAt ? "Anonim" : inq.name,
      maskedEmail: inq.anonymizedAt ? "—" : maskEmail(inq.email),
      status: inq.status,
      createdAt: inq.createdAt.toISOString(),
      opportunityTitle: inq.opportunity
        ? en
          ? inq.opportunity.titleEn
          : inq.opportunity.titleId
        : null,
    })),
  };
}

export async function listDashboardOpportunities(
  user: SessionUser,
  locale: Locale,
  params: { q?: string; status?: PublishStatus; sectorId?: number; page?: number },
) {
  const pageSize = 15;
  const page = Math.max(1, params.page ?? 1);
  const andWhere: Prisma.OpportunityWhereInput[] = [opportunityScope(user)];

  if (params.status) andWhere.push({ status: params.status });
  if (params.sectorId) andWhere.push({ sectorId: params.sectorId });
  if (params.q?.trim()) {
    const q = params.q.trim();
    andWhere.push({
      OR: [
        { titleId: { contains: q } },
        { titleEn: { contains: q } },
        { slug: { contains: q } },
      ],
    });
  }

  const where: Prisma.OpportunityWhereInput = { AND: andWhere };
  const [total, rows, sectors] = await Promise.all([
    prisma.opportunity.count({ where }),
    prisma.opportunity.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { sector: true, district: true },
    }),
    prisma.sector.findMany({
      where: user.role === "DINAS" && user.agencyId ? { agencyId: user.agencyId } : {},
      orderBy: { sortOrder: "asc" },
      select: { id: true, nameId: true, nameEn: true },
    }),
  ]);

  const en = locale === "en";
  return {
    items: rows.map((o) => ({
      id: o.id,
      slug: o.slug,
      title: en ? o.titleEn : o.titleId,
      sectorName: en ? o.sector.nameEn : o.sector.nameId,
      districtName: o.district.name,
      value: formatRupiah(o.investmentValue, locale),
      status: o.status,
      featured: o.featured,
    })),
    sectors: sectors.map((s) => ({ id: s.id, name: en ? s.nameEn : s.nameId })),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getOpportunityFormOptions(user: SessionUser, locale: Locale) {
  const [sectors, districts] = await Promise.all([
    prisma.sector.findMany({
      where: user.role === "DINAS" && user.agencyId ? { agencyId: user.agencyId } : {},
      orderBy: { sortOrder: "asc" },
      select: { id: true, nameId: true, nameEn: true },
    }),
    prisma.district.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  const en = locale === "en";
  return {
    sectors: sectors.map((s) => ({ id: s.id, name: en ? s.nameEn : s.nameId })),
    districts,
  };
}

export async function getAiMonitoringData() {
  const [published, embedded, clustered, searchLogCount, activeRun, recentLogs] =
    await Promise.all([
      prisma.opportunity.count({ where: { status: "PUBLISHED" } }),
      prisma.opportunity.count({
        where: { status: "PUBLISHED", embeddingHash: { not: null } },
      }),
      prisma.opportunity.count({
        where: { status: "PUBLISHED", clusterId: { not: null } },
      }),
      prisma.searchLog.count(),
      prisma.clusterRun.findFirst({
        where: { isActive: true },
        orderBy: { createdAt: "desc" },
        include: {
          clusters: {
            orderBy: { index: "asc" },
            include: { opportunities: {
              where: { status: "PUBLISHED" }, orderBy: { id: "asc" },
              select: { titleId: true, titleEn: true, investmentValue: true,
                estRoiPercent: true, paybackYears: true, jobsEstimate: true, landAreaHa: true },
            } },
          },
        },
      }),
      prisma.searchLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);

  return {
    published,
    embedded,
    clustered,
    searchLogCount,
    activeRun: activeRun
      ? {
          id: activeRun.id,
          k: activeRun.k,
          inertia: activeRun.inertia ? Number(activeRun.inertia) : null,
          silhouette: activeRun.silhouette ? Number(activeRun.silhouette) : null,
          createdAt: activeRun.createdAt.toISOString(),
          clusters: activeRun.clusters.map((c) => ({
            id: c.id,
            index: c.index,
            labelId: c.labelId,
            labelEn: c.labelEn,
            count: c.opportunities.length,
            members: c.opportunities,
          })),
        }
      : null,
    recentLogs: recentLogs.map((l) => ({
      id: l.id,
      queryText: l.queryText,
      resultCount: l.resultCount,
      method: l.method,
      locale: l.locale,
      durationMs: l.durationMs,
      createdAt: l.createdAt.toISOString(),
    })),
  };
}
