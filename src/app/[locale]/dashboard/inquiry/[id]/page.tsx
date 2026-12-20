import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { InquiryDetailPanel } from "@/components/dashboard/admin/inquiry-detail-panel";
import { PageHeader } from "@/components/dashboard/ui/page-header";
import { Button } from "@/components/ui/button";
import { Link, redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { requireRole, STAFF_ROLES } from "@/lib/auth/session";
import { getInquiryDetail } from "@/lib/data/dashboard-admin";
import { canManageInquiry } from "@/lib/data/dashboard-scope";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dashboard/inquiry/[id]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "dashboardAdmin.inquiries" });
  return { title: t("detailTitle") };
}

export default async function DashboardInquiryDetailPage({
  params,
}: PageProps<"/[locale]/dashboard/inquiry/[id]">) {
  const { locale, id } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const inqId = Number(id);
  if (!Number.isInteger(inqId) || inqId <= 0) notFound();

  const user = await requireRole(STAFF_ROLES, {
    locale,
    next: `/dashboard/inquiry/${inqId}`,
  });
  const [detail, t] = await Promise.all([
    getInquiryDetail(inqId, locale),
    getTranslations("dashboardAdmin.inquiries"),
  ]);
  if (!detail) notFound();

  if (
    !canManageInquiry(user, {
      assignedAgencyId: detail.assignedAgencyId,
      opportunitySectorAgencyId: detail.opportunitySectorAgencyId,
    })
  ) {
    redirect({ href: "/dashboard/inquiry", locale });
  }

  return (
    <div>
      <PageHeader
        title={`${t("detailTitle")} · ${detail.trackingCode}`}
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/inquiry">
              <ArrowLeft aria-hidden />
              {t("title")}
            </Link>
          </Button>
        }
      />
      <InquiryDetailPanel role={user.role} inquiry={detail} />
    </div>
  );
}
