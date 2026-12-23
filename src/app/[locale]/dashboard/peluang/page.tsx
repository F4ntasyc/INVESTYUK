import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { EmptyState } from "@/components/dashboard/ui/empty-state";
import { FlashBanner } from "@/components/dashboard/ui/flash-banner";
import { PageHeader } from "@/components/dashboard/ui/page-header";
import { Pagination } from "@/components/dashboard/ui/pagination";
import { StatusBadge } from "@/components/dashboard/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getPathname, Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { requireRole, STAFF_ROLES } from "@/lib/auth/session";
import { listDashboardOpportunities } from "@/lib/data/dashboard";
import type { PublishStatus } from "@/generated/prisma/client";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dashboard/peluang">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "dashboard.opportunities" });
  return { title: t("title") };
}

const STATUSES: PublishStatus[] = ["DRAFT", "PUBLISHED", "ARCHIVED"];

export default async function DashboardPeluangPage({
  params,
  searchParams,
}: PageProps<"/[locale]/dashboard/peluang">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const user = await requireRole(STAFF_ROLES, { locale, next: "/dashboard/peluang" });
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const status = STATUSES.find((s) => s === sp.status);
  const sectorId =
    typeof sp.sektor === "string" && Number.isInteger(Number(sp.sektor)) && Number(sp.sektor) > 0
      ? Number(sp.sektor)
      : undefined;
  const pageRaw = typeof sp.hal === "string" ? Number(sp.hal) : 1;
  const page = Number.isInteger(pageRaw) && pageRaw > 0 ? pageRaw : 1;
  const flash = typeof sp.flash === "string" ? sp.flash : undefined;

  const [data, t, tc, ts] = await Promise.all([
    listDashboardOpportunities(user, locale, { q, status, sectorId, page }),
    getTranslations("dashboard.opportunities"),
    getTranslations("dashboard.common"),
    getTranslations("dashboard.statuses"),
  ]);

  return (
    <div>
      <PageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        action={
          <Button asChild>
            <Link href="/dashboard/peluang/baru">
              <Plus aria-hidden />
              {tc("create")}
            </Link>
          </Button>
        }
      />

      {flash === "archived" ? <FlashBanner tone="success" message={t("archivedFlash")} /> : null}
      {flash === "deleted" ? <FlashBanner tone="success" message={t("deletedFlash")} /> : null}

      <form
        action={getPathname({ href: "/dashboard/peluang", locale })}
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
          aria-label={t("colSector")}
          defaultValue={sectorId ?? ""}
          className="h-11 rounded-full border border-input bg-white px-4 text-sm"
        >
          <option value="">{tc("all")}</option>
          {data.sectors.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <Button type="submit" size="sm">
          {tc("filter")}
        </Button>
      </form>

      {data.items.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <div className="overflow-x-auto rounded-card border border-border bg-white shadow-card">
          <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-section text-xs font-semibold tracking-wider text-text-2 uppercase">
                <th className="p-4">{t("colTitle")}</th>
                <th className="p-4">{t("colSector")}</th>
                <th className="p-4">{t("colDistrict")}</th>
                <th className="p-4">{t("colValue")}</th>
                <th className="p-4">{t("colStatus")}</th>
                <th className="p-4 text-right">{tc("actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.items.map((o) => (
                <tr key={o.id} className="hover:bg-section/50">
                  <td className="p-4 font-semibold text-navy">{o.title}</td>
                  <td className="p-4 text-text-2">{o.sectorName}</td>
                  <td className="p-4 text-text-2">{o.districtName}</td>
                  <td className="p-4 font-medium tabular-nums">{o.value}</td>
                  <td className="p-4">
                    <StatusBadge status={o.status} label={ts(o.status)} />
                  </td>
                  <td className="p-4 text-right">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/dashboard/peluang/${o.id}`}>{tc("edit")}</Link>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        pathname="/dashboard/peluang"
        query={{
          q: q || undefined,
          status,
          sektor: sectorId ? String(sectorId) : undefined,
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
