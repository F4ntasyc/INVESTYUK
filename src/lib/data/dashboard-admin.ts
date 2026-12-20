import "server-only";
import type { InquiryStatus, Prisma, Role } from "@/generated/prisma/client";
import type { Locale } from "@/i18n/routing";
import type { SessionUser } from "@/lib/auth/session";
import { inquiryScope } from "@/lib/data/dashboard-scope";
import { maskEmail, maskPhone } from "@/lib/mask";
import { prisma } from "@/lib/prisma";

export async function listDashboardInquiries(
  user: SessionUser,
  locale: Locale,
  params: {
    q?: string;
    status?: InquiryStatus;
    sectorId?: number;
    agencyId?: number;
    sort?: "desc" | "asc";
    page?: number;
  },
) {
  const pageSize = 15;
  const page = Math.max(1, params.page ?? 1);
  const andWhere: Prisma.InquiryWhereInput[] = [inquiryScope(user)];
  if (params.status) andWhere.push({ status: params.status });
  if (params.sectorId) {
    andWhere.push({ opportunity: { sectorId: params.sectorId } });
  }
  if (params.agencyId && user.role === "ADMIN") {
    andWhere.push({ assignedAgencyId: params.agencyId });
  }
  if (params.q?.trim()) {
    andWhere.push({ trackingCode: { contains: params.q.trim().toUpperCase() } });
  }
  const where: Prisma.InquiryWhereInput = { AND: andWhere };

  const [total, rows, sectors, agencies] = await Promise.all([
    prisma.inquiry.count({ where }),
    prisma.inquiry.findMany({
      where,
      orderBy: { createdAt: params.sort === "asc" ? "asc" : "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        opportunity: { select: { titleId: true, titleEn: true } },
        assignedAgency: { select: { nameId: true, nameEn: true } },
      },
    }),
    prisma.sector.findMany({
      where: user.role === "DINAS" && user.agencyId ? { agencyId: user.agencyId } : {},
      orderBy: { sortOrder: "asc" },
      select: { id: true, nameId: true, nameEn: true },
    }),
    user.role === "ADMIN"
      ? prisma.agency.findMany({
          orderBy: { id: "asc" },
          select: { id: true, nameId: true, nameEn: true },
        })
      : Promise.resolve([]),
  ]);

  const en = locale === "en";
  return {
    items: rows.map((r) => ({
      id: r.id,
      trackingCode: r.trackingCode,
      name: r.anonymizedAt ? "Anonim" : r.name,
      maskedEmail: r.anonymizedAt ? "—" : maskEmail(r.email),
      maskedPhone: r.anonymizedAt ? "—" : maskPhone(r.phone),
      status: r.status,
      anonymized: Boolean(r.anonymizedAt),
      createdAt: r.createdAt.toISOString(),
      opportunityTitle: r.opportunity
        ? en
          ? r.opportunity.titleEn
          : r.opportunity.titleId
        : null,
      agencyName: r.assignedAgency
        ? en
          ? r.assignedAgency.nameEn
          : r.assignedAgency.nameId
        : null,
    })),
    sectors: sectors.map((s) => ({ id: s.id, name: en ? s.nameEn : s.nameId })),
    agencies: agencies.map((a) => ({ id: a.id, name: en ? a.nameEn : a.nameId })),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getInquiryDetail(id: number, locale: Locale) {
  const inq = await prisma.inquiry.findUnique({
    where: { id },
    include: {
      opportunity: {
        select: {
          id: true,
          slug: true,
          titleId: true,
          titleEn: true,
          sector: {
            select: {
              agencyId: true,
              nameId: true,
              nameEn: true,
              agency: { select: { nameId: true, nameEn: true } },
            },
          },
        },
      },
      assignedAgency: { select: { id: true, nameId: true, nameEn: true } },
      events: {
        orderBy: { createdAt: "asc" },
        include: { actor: { select: { name: true, email: true } } },
      },
    },
  });
  if (!inq) return null;

  const agencies = await prisma.agency.findMany({
    orderBy: { id: "asc" },
    select: { id: true, nameId: true, nameEn: true },
  });

  const en = locale === "en";
  return {
    id: inq.id,
    trackingCode: inq.trackingCode,
    status: inq.status,
    anonymized: Boolean(inq.anonymizedAt),
    senderName: inq.anonymizedAt ? "Anonim" : inq.name,
    maskedEmail: inq.anonymizedAt ? "—" : maskEmail(inq.email),
    maskedPhone: inq.anonymizedAt ? "—" : maskPhone(inq.phone),
    organization: inq.anonymizedAt ? null : inq.organization,
    message: inq.message,
    createdAt: inq.createdAt.toISOString(),
    assignedAgencyId: inq.assignedAgencyId,
    opportunitySectorAgencyId: inq.opportunity?.sector.agencyId ?? null,
    suggestedAgencyName: inq.opportunity?.sector.agency
      ? en
        ? inq.opportunity.sector.agency.nameEn
        : inq.opportunity.sector.agency.nameId
      : null,
    opportunity: inq.opportunity
      ? {
          slug: inq.opportunity.slug,
          title: en ? inq.opportunity.titleEn : inq.opportunity.titleId,
          sectorName: en ? inq.opportunity.sector.nameEn : inq.opportunity.sector.nameId,
        }
      : null,
    agencies: agencies.map((a) => ({ id: a.id, name: en ? a.nameEn : a.nameId })),
    events: inq.events.map((e) => ({
      id: e.id,
      type: e.type,
      fromStatus: e.fromStatus,
      toStatus: e.toStatus,
      message: e.message,
      isPublic: e.isPublic,
      actorLabel: e.actor?.name || e.actor?.email || null,
      createdAt: e.createdAt.toISOString(),
    })),
  };
}

export async function getMasterData() {
  const [agencies, sectors, districts] = await Promise.all([
    prisma.agency.findMany({
      orderBy: { id: "asc" },
      include: { _count: { select: { sectors: true, users: true, inquiries: true } } },
    }),
    prisma.sector.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        agency: { select: { nameId: true, nameEn: true } },
        _count: { select: { opportunities: true } },
      },
    }),
    prisma.district.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { opportunities: true } } },
    }),
  ]);
  return {
    agencies,
    sectors,
    districts: districts.map((d) => ({
      id: d.id,
      slug: d.slug,
      name: d.name,
      latitude: Number(d.latitude),
      longitude: Number(d.longitude),
      opportunityCount: d._count.opportunities,
    })),
  };
}

export async function getAdminContentData() {
  const [procedures, faqs, articles] = await Promise.all([
    prisma.procedureStep.findMany({ orderBy: { stepOrder: "asc" } }),
    prisma.faq.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.article.findMany({ orderBy: { updatedAt: "desc" } }),
  ]);
  return {
    procedures,
    faqs,
    articles: articles.map((a) => ({
      id: a.id,
      slug: a.slug,
      titleId: a.titleId,
      titleEn: a.titleEn,
      excerptId: a.excerptId ?? "",
      excerptEn: a.excerptEn ?? "",
      contentId: a.contentId,
      contentEn: a.contentEn,
      category: a.category ?? "dasar",
      status: a.status,
    })),
  };
}

export async function listAdminUsers(params: {
  q?: string;
  role?: Role;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
}) {
  const pageSize = Math.min(Math.max(params.pageSize ?? 20, 1), 50);
  const page = Math.max(1, params.page ?? 1);
  const where: Prisma.UserWhereInput = {
    ...(params.role ? { role: params.role } : {}),
    ...(typeof params.isActive === "boolean" ? { isActive: params.isActive } : {}),
    ...(params.q?.trim()
      ? {
          OR: [
            { name: { contains: params.q.trim() } },
            { email: { contains: params.q.trim() } },
          ],
        }
      : {}),
  };
  const [total, users, agencies] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: [{ role: "asc" }, { createdAt: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        agencyId: true,
        isActive: true,
        agency: { select: { nameId: true, nameEn: true } },
      },
    }),
    prisma.agency.findMany({ orderBy: { id: "asc" }, select: { id: true, nameId: true, nameEn: true } }),
  ]);
  return {
    users,
    agencies,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function listDeletionRequests(params: { page?: number; pageSize?: number } = {}) {
  const pageSize = Math.min(Math.max(params.pageSize ?? 20, 1), 50);
  const page = Math.max(1, params.page ?? 1);
  const [total, rows] = await Promise.all([
    prisma.deletionRequest.count(),
    prisma.deletionRequest.findMany({
      orderBy: [{ status: "asc" }, { requestedAt: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  return {
    items: rows.map((r) => ({
      id: r.id,
      email: r.email,
      trackingCode: r.trackingCode,
      status: r.status,
      requestedAt: r.requestedAt.toISOString(),
      processedAt: r.processedAt?.toISOString() ?? null,
    })),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}
