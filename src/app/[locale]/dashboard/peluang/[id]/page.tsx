import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { OpportunityForm } from "@/components/dashboard/opportunity-form";
import { FlashBanner } from "@/components/dashboard/ui/flash-banner";
import { PageHeader } from "@/components/dashboard/ui/page-header";
import { redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { requireRole, STAFF_ROLES } from "@/lib/auth/session";
import { getOpportunityFormOptions } from "@/lib/data/dashboard";
import { canManageOpportunity } from "@/lib/data/dashboard-scope";
import { prisma } from "@/lib/prisma";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dashboard/peluang/[id]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "dashboard.opportunities" });
  return { title: t("editTitle") };
}

export default async function DashboardPeluangEditPage({
  params,
  searchParams,
}: PageProps<"/[locale]/dashboard/peluang/[id]">) {
  const { locale, id } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const oppId = Number(id);
  if (!Number.isInteger(oppId) || oppId <= 0) notFound();

  const user = await requireRole(STAFF_ROLES, {
    locale,
    next: `/dashboard/peluang/${oppId}`,
  });
  const [opp, options, t] = await Promise.all([
    prisma.opportunity.findUnique({
      where: { id: oppId },
      include: {
        sector: { select: { agencyId: true } },
        images: { orderBy: { sortOrder: "asc" } },
        requirements: { orderBy: { sortOrder: "asc" } },
      },
    }),
    getOpportunityFormOptions(user, locale),
    getTranslations("dashboard.opportunities"),
  ]);
  if (!opp) notFound();
  if (!canManageOpportunity(user, opp.sector.agencyId)) {
    redirect({ href: "/dashboard/peluang", locale });
  }

  const sp = await searchParams;
  return (
    <div>
      <PageHeader title={t("editTitle")} subtitle={opp.titleId} />
      {sp.flash === "created" ? <FlashBanner tone="success" message={t("createdFlash")} /> : null}
      <OpportunityForm
        sectors={options.sectors}
        districts={options.districts}
        initial={{
          id: opp.id,
          slug: opp.slug,
          titleId: opp.titleId,
          titleEn: opp.titleEn,
          summaryId: opp.summaryId,
          summaryEn: opp.summaryEn,
          descriptionId: opp.descriptionId,
          descriptionEn: opp.descriptionEn,
          sectorId: opp.sectorId,
          districtId: opp.districtId,
          address: opp.address ?? "",
          latitude: String(opp.latitude),
          longitude: String(opp.longitude),
          investmentValue: opp.investmentValue.toString(),
          estRoiPercent: String(opp.estRoiPercent),
          paybackYears: String(opp.paybackYears),
          landAreaHa: opp.landAreaHa !== null ? String(opp.landAreaHa) : "",
          jobsEstimate: opp.jobsEstimate !== null ? String(opp.jobsEstimate) : "",
          status: opp.status,
          featured: opp.featured,
          coverImageUrl: opp.coverImageUrl ?? null,
          images: opp.images.map((i) => ({ id: i.id, url: i.url, altId: i.altId })),
          requirements: opp.requirements.map((r) => ({
            id: r.id,
            textId: r.textId,
            textEn: r.textEn,
          })),
        }}
      />
    </div>
  );
}
