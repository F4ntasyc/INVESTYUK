import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MasterDataTabs } from "@/components/dashboard/admin/master-data-tabs";
import { PageHeader } from "@/components/dashboard/ui/page-header";
import { routing } from "@/i18n/routing";
import { requireRole } from "@/lib/auth/session";
import { getMasterData } from "@/lib/data/dashboard-admin";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dashboard/sektor">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "dashboardAdmin.master" });
  return { title: t("title") };
}

export default async function DashboardSektorPage({
  params,
}: PageProps<"/[locale]/dashboard/sektor">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  await requireRole(["ADMIN"], { locale, next: "/dashboard/sektor" });
  const [data, t] = await Promise.all([
    getMasterData(),
    getTranslations("dashboardAdmin.master"),
  ]);

  return (
    <div>
      <PageHeader title={t("title")} subtitle={t("subtitle")} />
      <MasterDataTabs
        agencies={data.agencies}
        sectors={data.sectors}
        districts={data.districts}
      />
    </div>
  );
}
