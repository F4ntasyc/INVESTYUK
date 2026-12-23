import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ContentTabs } from "@/components/dashboard/admin/content-tabs";
import { PageHeader } from "@/components/dashboard/ui/page-header";
import { routing } from "@/i18n/routing";
import { requireRole } from "@/lib/auth/session";
import { getAdminContentData } from "@/lib/data/dashboard-admin";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dashboard/konten">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "dashboardAdmin.content" });
  return { title: t("title") };
}

export default async function DashboardKontenPage({
  params,
}: PageProps<"/[locale]/dashboard/konten">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  await requireRole(["ADMIN"], { locale, next: "/dashboard/konten" });
  const [data, t] = await Promise.all([
    getAdminContentData(),
    getTranslations("dashboardAdmin.content"),
  ]);

  return (
    <div>
      <PageHeader title={t("title")} subtitle={t("subtitle")} />
      <ContentTabs
        procedures={data.procedures}
        faqs={data.faqs}
        articles={data.articles}
      />
    </div>
  );
}
