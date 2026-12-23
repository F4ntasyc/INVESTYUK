import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DeletionManager } from "@/components/dashboard/admin/deletion-manager";
import { FlashBanner } from "@/components/dashboard/ui/flash-banner";
import { PageHeader } from "@/components/dashboard/ui/page-header";
import { Pagination } from "@/components/dashboard/ui/pagination";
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
  const pageRaw = typeof sp.hal === "string" ? Number(sp.hal) : 1;
  const page = Number.isInteger(pageRaw) && pageRaw > 0 ? pageRaw : 1;

  const [data, t, tc] = await Promise.all([
    listDeletionRequests({ page }),
    getTranslations("dashboardAdmin.deletion"),
    getTranslations("dashboard.common"),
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
      <DeletionManager requests={data.items} />
      <Pagination
        pathname="/dashboard/hapus-data"
        query={{}}
        page={data.page}
        totalPages={data.totalPages}
        labels={{
          page: tc("page", { page: data.page, total: data.totalPages }),
          prev: tc("prev"),
          next: tc("next"),
        }}
      />
    </div>
  );
}
