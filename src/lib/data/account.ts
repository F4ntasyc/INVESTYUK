import "server-only";
import type { Locale } from "@/i18n/routing";
import type { OpportunityCardData } from "@/lib/data/opportunities";
import { formatRupiah, formatRupiahPendek } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { toSectorColor } from "@/lib/sector-colors";

/**
 * Tautkan inquiry lama yang dikirim tanpa akun dengan email yang sama setelah
 * email pengguna terverifikasi (FR-INQ-07).
 */
export async function linkVerifiedInquiries(userId: string, email: string) {
  return prisma.inquiry.updateMany({
    where: {
      email: email.trim().toLowerCase(),
      userId: null,
      anonymizedAt: null,
    },
    data: { userId },
  });
}

export async function getAccountOverview(userId: string, locale: Locale) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      emailVerified: true,
    },
  });
  if (!user) return null;

  if (user.emailVerified) {
    await linkVerifiedInquiries(user.id, user.email);
  }

  const en = locale === "en";
  const [inquiries, saved] = await Promise.all([
    prisma.inquiry.findMany({
      where: { userId: user.id, anonymizedAt: null },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        trackingCode: true,
        status: true,
        createdAt: true,
        opportunity: { select: { slug: true, titleId: true, titleEn: true } },
      },
    }),
    prisma.savedOpportunity.findMany({
      where: { userId: user.id, opportunity: { status: "PUBLISHED" } },
      orderBy: { createdAt: "desc" },
      include: {
        opportunity: {
          include: {
            sector: true,
            district: true,
            cluster: true,
            images: { orderBy: { sortOrder: "asc" }, take: 1 },
          },
        },
      },
    }),
  ]);

  const savedCards: OpportunityCardData[] = saved.map(({ opportunity: o }) => {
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
  });

  return {
    user: {
      id: user.id,
      name: user.name ?? "",
      email: user.email,
      role: user.role,
      emailVerified: Boolean(user.emailVerified),
    },
    inquiries: inquiries.map((inq) => ({
      id: inq.id,
      trackingCode: inq.trackingCode,
      status: inq.status,
      createdAt: inq.createdAt.toISOString(),
      opportunity: inq.opportunity
        ? {
            slug: inq.opportunity.slug,
            title: en ? inq.opportunity.titleEn : inq.opportunity.titleId,
          }
        : null,
    })),
    saved: savedCards,
  };
}
