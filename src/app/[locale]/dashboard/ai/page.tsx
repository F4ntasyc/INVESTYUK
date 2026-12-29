import { ClusteringPanel, ClusterEditor } from "@/components/dashboard/clustering-panel";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@/components/dashboard/ui/page-header";
import { routing } from "@/i18n/routing";
import { requireRole } from "@/lib/auth/session";
import { getAiMonitoringData } from "@/lib/data/dashboard";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dashboard/ai">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "dashboard.ai" });
  return { title: t("title") };
}

export default async function DashboardAiPage({
  params,
}: PageProps<"/[locale]/dashboard/ai">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  await requireRole(["ADMIN"], { locale, next: "/dashboard/ai" });
  const [data, t] = await Promise.all([
    getAiMonitoringData(),
    getTranslations("dashboard.ai"),
  ]);

  const fmt = new Intl.NumberFormat(locale, { maximumFractionDigits: 4 });
  function range(values: (number | null)[]) {
    const sorted = values.filter(v => v !== null).sort((a, b) => a - b);
    if (!sorted.length) return "—";
    const first = fmt.format(sorted[0]);
    const last = fmt.format(sorted[sorted.length - 1]);
    return first === last ? first : first + " – " + last;
  }
  const stats = [
    { label: t("statPublished"), value: data.published },
    { label: t("statEmbedded"), value: data.embedded },
    { label: t("statClustered"), value: data.clustered },
    { label: t("statSearchLogs"), value: data.searchLogCount },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-card border border-border bg-white p-5 shadow-card">
            <p className="text-xs font-medium text-text-2">{s.label}</p>
            <p className="mt-2 text-2xl font-extrabold text-navy tabular-nums">{s.value}</p>
          </div>
        ))}
      </section>

      <ClusteringPanel />

      <section className="rounded-card border border-border bg-white p-6 shadow-card">
        <h2 className="text-lg font-bold text-navy">{t("clusterRunTitle")}</h2>
        {!data.activeRun ? (
          <p className="mt-3 text-sm text-text-2">{t("clusterRunEmpty")}</p>
        ) : (
          <div className="mt-3 space-y-4">
            <p className="text-sm text-text-2">
              {new Date(data.activeRun.createdAt).toLocaleString(locale, { timeZone: "Asia/Jakarta" })} WIB · {" "}
              {t("clusterMeta", {
                k: data.activeRun.k,
                inertia: data.activeRun.inertia ?? "—",
                silhouette: data.activeRun.silhouette ?? "—",
              })}
            </p>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {data.activeRun.clusters.map((c) => (
                <li key={c.id} className="rounded-xl bg-section p-4 text-sm">
                  <p className="font-bold text-navy">
                    #{c.index} {locale === "en" ? c.labelEn : c.labelId}
                  </p>
                  <p className="mt-1 text-xs text-text-2 tabular-nums">{t("items", { count: c.count })}</p>
                  <details className="mt-2 break-words">
                    <summary className="cursor-pointer font-semibold text-blue">{t("profile")}</summary>
                    <dl className="my-3 space-y-2 tabular-nums">
                      {([
                        ["capital", range(c.members.map(o => Number(o.investmentValue)))],
                        ["roi", range(c.members.map(o => Number(o.estRoiPercent)))],
                        ["payback", range(c.members.map(o => Number(o.paybackYears)))],
                        ["jobs", range(c.members.map(o => o.jobsEstimate))],
                        ["land", range(c.members.map(o => o.landAreaHa == null ? null : Number(o.landAreaHa)))],
                      ] as const).map(([key, value]) => (
                        <div key={key}><dt className="text-xs text-text-2">{t(key)}</dt><dd>{value}</dd></div>
                      ))}
                    </dl>
                    <ul className="list-disc space-y-1 pl-4">
                      {c.members.map((o, i) => <li key={i}>{locale === "en" ? o.titleEn : o.titleId}</li>)}
                    </ul>
                  </details>
                  <ClusterEditor cluster={{ id: c.id, labelId: c.labelId, labelEn: c.labelEn }} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="rounded-card border border-border bg-white p-6 shadow-card">
        <h2 className="text-lg font-bold text-navy">{t("searchLogsTitle")}</h2>
        {data.recentLogs.length === 0 ? (
          <p className="mt-3 text-sm text-text-2">{t("searchLogsEmpty")}</p>
        ) : (
          <ul className="mt-3 divide-y divide-border text-sm">
            {data.recentLogs.map((log) => (
              <li key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="font-medium text-navy">{log.queryText}</span>
                <span className="text-xs text-text-2 tabular-nums">
                  {log.method} · {log.resultCount} results · {log.locale}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
