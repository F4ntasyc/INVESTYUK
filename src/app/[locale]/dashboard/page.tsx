import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { OverviewCharts } from "@/components/dashboard/overview-charts";
import { PageHeader } from "@/components/dashboard/ui/page-header";
import { StatusBadge } from "@/components/dashboard/ui/status-badge";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { requireRole, STAFF_ROLES } from "@/lib/auth/session";
import { getDashboardOverview } from "@/lib/data/dashboard";
import { formatNumber } from "@/lib/format";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dashboard">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "dashboard.overview" });
  return { title: t("title") };
}

export default async function DashboardOverviewPage({
  params,
}: PageProps<"/[locale]/dashboard">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const user = await requireRole(STAFF_ROLES, { locale, next: "/dashboard" });
  const [data, t, ts] = await Promise.all([
    getDashboardOverview(user, locale),
    getTranslations("dashboard.overview"),
    getTranslations("dashboard.statuses"),
  ]);

  const kpis = [
    { label: t("kpiPublished"), value: data.kpi.published, tone: "text-icon-green" },
    { label: t("kpiDraft"), value: data.kpi.draft, tone: "text-icon-orange" },
    { label: t("kpiInquiryNew"), value: data.kpi.inquiryNew, tone: "text-icon-blue" },
    { label: t("kpiInquiryOpen"), value: data.kpi.inquiryOpen, tone: "text-icon-purple" },
    { label: t("kpiInquiry30"), value: data.kpi.inquiry30, tone: "text-navy" },
    { label: t("kpiInquiryTotal"), value: data.kpi.inquiryTotal, tone: "text-navy" },
  ];

  const dateFmt = new Intl.DateTimeFormat(locale === "en" ? "en-US" : "id-ID", {
    dateStyle: "medium",
  });

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((item) => (
          <div key={item.label} className="rounded-card border border-border bg-white p-5 shadow-card">
            <p className="text-xs font-medium text-text-2">{item.label}</p>
            <p className={`mt-2 text-2xl font-extrabold tabular-nums ${item.tone}`}>
              {formatNumber(item.value, locale)}
            </p>
          </div>
        ))}
      </section>

      <OverviewCharts
        inquiryBySector={data.charts.inquiryBySector}
        oppBySector={data.charts.oppBySector}
        trend={data.charts.trend}
        labels={{
          inquiryBySector: t("chartInquirySector"),
          oppBySector: t("chartOppSector"),
          trend: t("chartTrend"),
          empty: t("chartEmpty"),
        }}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-card border border-border bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-navy">{t("recentInquiriesTitle")}</h2>
            <Link
              href="/dashboard/inquiry"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue hover:underline"
            >
              {t("viewAll")}
              <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          </div>
          {data.recentInquiries.length === 0 ? (
            <p className="text-sm text-text-2">{t("recentInquiriesEmpty")}</p>
          ) : (
            <ul className="divide-y divide-border">
              {data.recentInquiries.map((inq) => (
                <li key={inq.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <div className="min-w-0">
                    <Link
                      href={`/dashboard/inquiry/${inq.id}`}
                      className="font-mono font-bold text-navy hover:text-blue hover:underline"
                    >
                      {inq.trackingCode}
                    </Link>
                    <p className="truncate text-xs text-text-2">
                      {inq.name} · {inq.maskedEmail}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={inq.status} label={ts(inq.status)} />
                    <span className="text-xs text-text-2 tabular-nums">
                      {dateFmt.format(new Date(inq.createdAt))}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-card border border-border bg-white p-5 shadow-card">
          <h2 className="mb-4 text-base font-bold text-navy">{t("popularSearchTitle")}</h2>
          {data.popularSearches.length === 0 ? (
            <p className="text-sm text-text-2">{t("popularSearchEmpty")}</p>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {data.popularSearches.map((s) => (
                <li key={s.query} className="flex items-center justify-between py-2.5">
                  <span className="font-medium text-navy">{s.query}</span>
                  <span className="rounded-full bg-section px-2.5 py-0.5 text-xs font-semibold text-text-2 tabular-nums">
                    {s.count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
