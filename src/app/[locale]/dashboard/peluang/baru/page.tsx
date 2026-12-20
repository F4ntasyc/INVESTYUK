import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { OpportunityForm } from "@/components/dashboard/opportunity-form";
import { PageHeader } from "@/components/dashboard/ui/page-header";
import { routing } from "@/i18n/routing";
import { requireRole, STAFF_ROLES } from "@/lib/auth/session";
import { getOpportunityFormOptions } from "@/lib/data/dashboard";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dashboard/peluang/baru">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "dashboard.opportunities" });
  return { title: t("newTitle") };
}

export default async function DashboardPeluangBaruPage({
  params,
}: PageProps<"/[locale]/dashboard/peluang/baru">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const user = await requireRole(STAFF_ROLES, { locale, next: "/dashboard/peluang/baru" });
  const [options, t] = await Promise.all([
    getOpportunityFormOptions(user, locale),
    getTranslations("dashboard.opportunities"),
  ]);

  return (
    <div>
      <PageHeader title={t("newTitle")} />
      <OpportunityForm
        sectors={options.sectors}
        districts={options.districts}
        initial={{
          slug: "",
          titleId: "",
          titleEn: "",
          summaryId: "",
          summaryEn: "",
          descriptionId: "",
          descriptionEn: "",
          sectorId: options.sectors[0]?.id ?? 1,
          districtId: options.districts[0]?.id ?? 1,
          address: "",
          latitude: "-7.36",
          longitude: "107.79",
          investmentValue: "1000000000",
          estRoiPercent: "15",
          paybackYears: "5",
          landAreaHa: "",
          jobsEstimate: "",
          status: "DRAFT",
          featured: false,
        }}
      />
    </div>
  );
}
