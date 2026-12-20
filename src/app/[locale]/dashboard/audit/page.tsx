import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { EmptyState } from "@/components/dashboard/ui/empty-state";
import { PageHeader } from "@/components/dashboard/ui/page-header";
import { Pagination } from "@/components/dashboard/ui/pagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getPathname, Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dashboard/audit">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "dashboard.audit" });
  return { title: t("title") };
}

function parseDateParam(val: unknown, endOfDay = false): Date | undefined {
  if (typeof val !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(val)) return undefined;
  const iso = endOfDay ? `${val}T23:59:59.999Z` : `${val}T00:00:00.000Z`;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export default async function DashboardAuditPage({
  params,
  searchParams,
}: PageProps<"/[locale]/dashboard/audit">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  await requireRole(["ADMIN"], { locale, next: "/dashboard/audit" });

  const sp = await searchParams;
  const actionQuery = typeof sp.aksi === "string" ? sp.aksi.trim() : "";
  const actorQuery = typeof sp.aktor === "string" ? sp.aktor.trim() : "";
  const fromStr = typeof sp.dari === "string" ? sp.dari.trim() : "";
  const toStr = typeof sp.sampai === "string" ? sp.sampai.trim() : "";
  const fromDate = parseDateParam(fromStr, false);
  const toDate = parseDateParam(toStr, true);
  const pageRaw = typeof sp.hal === "string" ? Number(sp.hal) : 1;
  const page = Number.isInteger(pageRaw) && pageRaw > 0 ? pageRaw : 1;
  const pageSize = 25;

  const andWhere: Prisma.AuditLogWhereInput[] = [];
  if (actionQuery) andWhere.push({ action: { contains: actionQuery } });
  if (actorQuery) {
    andWhere.push({
      actor: {
        OR: [
          { email: { contains: actorQuery } },
          { name: { contains: actorQuery } },
        ],
      },
    });
  }
  if (fromDate || toDate) {
    andWhere.push({
      createdAt: {
        ...(fromDate ? { gte: fromDate } : {}),
        ...(toDate ? { lte: toDate } : {}),
      },
    });
  }
  const where: Prisma.AuditLogWhereInput = andWhere.length > 0 ? { AND: andWhere } : {};

  const [total, logs, t, tc] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { actor: { select: { name: true, email: true } } },
    }),
    getTranslations("dashboard.audit"),
    getTranslations("dashboard.common"),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const dateFmt = new Intl.DateTimeFormat(locale === "en" ? "en-US" : "id-ID", {
    dateStyle: "short",
    timeStyle: "medium",
  });

  return (
    <div>
      <PageHeader title={t("title")} subtitle={t("subtitle")} />

      <form
        action={getPathname({ href: "/dashboard/audit", locale })}
        method="get"
        className="mb-5 flex flex-wrap items-center gap-3 rounded-card border border-border bg-white p-4 shadow-card"
      >
        <Input
          name="aksi"
          aria-label={t("actionFilter")}
          defaultValue={actionQuery}
          placeholder={t("actionFilter")}
          className="max-w-52"
        />
        <Input
          name="aktor"
          aria-label={t("actorFilter")}
          defaultValue={actorQuery}
          placeholder={t("actorFilter")}
          className="max-w-56"
        />
        <label className="flex items-center gap-2 text-xs font-medium text-text-2">
          <span>{t("fromDate")}</span>
          <Input
            name="dari"
            type="date"
            aria-label={t("fromLabel")}
            defaultValue={fromDate ? fromStr : ""}
            className="h-10 w-40 px-3 text-xs"
          />
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-text-2">
          <span>{t("toDate")}</span>
          <Input
            name="sampai"
            type="date"
            aria-label={t("toLabel")}
            defaultValue={toDate ? toStr : ""}
            className="h-10 w-40 px-3 text-xs"
          />
        </label>
        <Button type="submit" size="sm">
          {tc("filter")}
        </Button>
        <Button asChild variant="ghost" size="sm">
          <Link href="/dashboard/audit">{tc("reset")}</Link>
        </Button>
      </form>

      {logs.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <div className="overflow-x-auto rounded-card border border-border bg-white shadow-card">
          <table className="w-full min-w-[46rem] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-section font-semibold tracking-wider text-text-2 uppercase">
                <th className="p-3">{t("colTime")}</th>
                <th className="p-3">{t("colActor")}</th>
                <th className="p-3">{t("colAction")}</th>
                <th className="p-3">{t("colEntity")}</th>
                <th className="p-3">{t("colIp")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-section/50">
                  <td className="p-3 whitespace-nowrap text-text-2 tabular-nums">
                    {dateFmt.format(log.createdAt)}
                  </td>
                  <td className="p-3 text-navy">
                    {log.actor ? log.actor.email : t("system")}
                  </td>
                  <td className="p-3 font-mono font-semibold text-blue">{log.action}</td>
                  <td className="p-3 font-mono text-text-2">
                    {log.entityType}
                    {log.entityId ? `#${log.entityId}` : ""}
                  </td>
                  <td className="p-3 font-mono text-text-2">
                    {log.ipHash ? log.ipHash.slice(0, 12) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        pathname="/dashboard/audit"
        query={{
          aksi: actionQuery || undefined,
          aktor: actorQuery || undefined,
          dari: fromDate ? fromStr : undefined,
          sampai: toDate ? toStr : undefined,
        }}
        page={page}
        totalPages={totalPages}
        labels={{
          page: tc("page", { page, total: totalPages }),
          prev: tc("prev"),
          next: tc("next"),
        }}
      />
    </div>
  );
}
