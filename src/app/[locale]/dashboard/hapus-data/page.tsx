import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DeletionManager } from "@/components/dashboard/admin/deletion-manager";
import { FlashBanner } from "@/components/dashboard/ui/flash-banner";
import { PageHeader } from "@/components/dashboard/ui/page-header";
import { routing } from "@/i18n/routing";
import { requireRole } from "@/lib/auth/session";
import { listDeletionRequests } from "@/lib/data/dashboard-admin";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dashboard/hapus-data">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "dashboardAdmin.deletion" });
  return { title: t("title") };
}

export default async function DashboardHapusDataPage({
  params,
  searchParams,
}: PageProps<"/[locale]/dashboard/hapus-data">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  await requireRole(["ADMIN"], { locale, next: "/dashboard/hapus-data" });
  const sp = await searchParams;
  const [requests, t] = await Promise.all([
    listDeletionRequests(),
    getTranslations("dashboardAdmin.deletion"),
  ]);

  return (
    <div>
      <PageHeader title={t("title")} subtitle={t("subtitle")} />
      {sp.flash === "processed" ? (
        <FlashBanner tone="success" message={t("processedFlash")} />
      ) : null}
      {sp.flash === "rejected" ? (
        <FlashBanner tone="success" message={t("rejectedFlash")} />
      ) : null}
      <DeletionManager requests={requests} />
    </div>
  );
}
