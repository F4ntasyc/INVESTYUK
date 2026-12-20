import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { EmptyState } from "@/components/dashboard/ui/empty-state";
import { PageHeader } from "@/components/dashboard/ui/page-header";
import { Pagination } from "@/components/dashboard/ui/pagination";
import { StatusBadge } from "@/components/dashboard/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getPathname, Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { requireRole, STAFF_ROLES } from "@/lib/auth/session";
import { listDashboardInquiries } from "@/lib/data/dashboard-admin";
import type { InquiryStatus } from "@/generated/prisma/client";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dashboard/inquiry">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "dashboardAdmin.inquiries" });
  return { title: t("title") };
}

const STATUSES: InquiryStatus[] = ["NEW", "IN_PROGRESS", "REPLIED", "DONE"];

export default async function DashboardInquiryListPage({
  params,
  searchParams,
}: PageProps<"/[locale]/dashboard/inquiry">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const user = await requireRole(STAFF_ROLES, { locale, next: "/dashboard/inquiry" });
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const status = STATUSES.find((s) => s === sp.status);
  const sectorId =
    typeof sp.sektor === "string" && Number.isInteger(Number(sp.sektor)) && Number(sp.sektor) > 0
      ? Number(sp.sektor)
      : undefined;
  const agencyId =
    user.role === "ADMIN" &&
    typeof sp.dinas === "string" &&
    Number.isInteger(Number(sp.dinas)) &&
    Number(sp.dinas) > 0
      ? Number(sp.dinas)
      : undefined;
  const sort: "desc" | "asc" = sp.urut === "asc" ? "asc" : "desc";
  const pageRaw = typeof sp.hal === "string" ? Number(sp.hal) : 1;
  const page = Number.isInteger(pageRaw) && pageRaw > 0 ? pageRaw : 1;

  const [data, t, tc, ts] = await Promise.all([
    listDashboardInquiries(user, locale, { q, status, sectorId, agencyId, sort, page }),
    getTranslations("dashboardAdmin.inquiries"),
    getTranslations("dashboard.common"),
    getTranslations("dashboard.statuses"),
  ]);

  const dateFmt = new Intl.DateTimeFormat(locale === "en" ? "en-US" : "id-ID", {
    dateStyle: "medium",
  });

  return (
    <div>
      <PageHeader title={t("title")} subtitle={t("subtitle")} />

      <form
        action={getPathname({ href: "/dashboard/inquiry", locale })}
        method="get"
        className="mb-5 flex flex-wrap items-center gap-3 rounded-card border border-border bg-white p-4 shadow-card"
      >
        <Input
          name="q"
          aria-label={t("searchPlaceholder")}
          defaultValue={q}
          placeholder={t("searchPlaceholder")}
          className="max-w-xs"
        />
        <select
          name="status"
          aria-label={t("colStatus")}
          defaultValue={status ?? ""}
          className="h-11 rounded-full border border-input bg-white px-4 text-sm"
        >
          <option value="">{tc("all")}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {ts(s)}
            </option>
          ))}
        </select>
        <select
          name="sektor"
          aria-label={t("allSectors")}
          defaultValue={sectorId ?? ""}
          className="h-11 rounded-full border border-input bg-white px-4 text-sm"
        >
          <option value="">{t("allSectors")}</option>
          {data.sectors.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        {user.role === "ADMIN" ? (
          <select
            name="dinas"
            aria-label={t("allAgencies")}
            defaultValue={agencyId ?? ""}
            className="h-11 max-w-64 rounded-full border border-input bg-white px-4 text-sm"
          >
            <option value="">{t("allAgencies")}</option>
            {data.agencies.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        ) : null}
        <select
          name="urut"
          aria-label={t("sortNewest")}
          defaultValue={sort}
          className="h-11 rounded-full border border-input bg-white px-4 text-sm"
        >
          <option value="desc">{t("sortNewest")}</option>
          <option value="asc">{t("sortOldest")}</option>
        </select>
        <Button type="submit" size="sm">
          {tc("filter")}
        </Button>
        <Button asChild variant="ghost" size="sm">
          <Link href="/dashboard/inquiry">{tc("reset")}</Link>
        </Button>
      </form>

      {data.items.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <div className="overflow-x-auto rounded-card border border-border bg-white shadow-card">
          <table className="w-full min-w-[48rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-section text-xs font-semibold tracking-wider text-text-2 uppercase">
                <th className="p-4">{t("colCode")}</th>
                <th className="p-4">{t("colSender")}</th>
                <th className="p-4">{t("colOpp")}</th>
                <th className="p-4">{t("colAgency")}</th>
                <th className="p-4">{t("colStatus")}</th>
                <th className="p-4">{t("colDate")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.items.map((inq) => (
                <tr key={inq.id} className="hover:bg-section/50">
                  <td className="p-4">
                    <Link
                      href={`/dashboard/inquiry/${inq.id}`}
                      className="font-mono font-bold text-blue hover:underline"
                    >
                      {inq.trackingCode}
                    </Link>
                  </td>
                  <td className="p-4">
                    <p className="font-medium text-navy">{inq.name}</p>
                    <p className="font-mono text-xs text-text-2">{inq.maskedEmail}</p>
                  </td>
                  <td className="p-4 text-text-2">{inq.opportunityTitle ?? "—"}</td>
                  <td className="p-4 text-text-2">{inq.agencyName ?? t("unassigned")}</td>
                  <td className="p-4">
                    <StatusBadge status={inq.status} label={ts(inq.status)} />
                  </td>
                  <td className="p-4 text-xs text-text-2 tabular-nums">
                    {dateFmt.format(new Date(inq.createdAt))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        pathname="/dashboard/inquiry"
        query={{
          q: q || undefined,
          status,
          sektor: sectorId ? String(sectorId) : undefined,
          dinas: agencyId ? String(agencyId) : undefined,
          urut: sort === "asc" ? "asc" : undefined,
        }}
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
