import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { UsersManager } from "@/components/dashboard/admin/users-manager";
import { PageHeader } from "@/components/dashboard/ui/page-header";
import { Pagination } from "@/components/dashboard/ui/pagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getPathname, Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { requireRole } from "@/lib/auth/session";
import { listAdminUsers } from "@/lib/data/dashboard-admin";
import type { Role } from "@/generated/prisma/client";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dashboard/pengguna">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "dashboardAdmin.users" });
  return { title: t("title") };
}

const ROLES: Role[] = ["INVESTOR", "DINAS", "ADMIN"];

export default async function DashboardPenggunaPage({
  params,
  searchParams,
}: PageProps<"/[locale]/dashboard/pengguna">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const admin = await requireRole(["ADMIN"], { locale, next: "/dashboard/pengguna" });
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const role = ROLES.find((r) => r === sp.peran);
  const statusRaw = typeof sp.status === "string" ? sp.status : "";
  const isActive = statusRaw === "aktif" ? true : statusRaw === "nonaktif" ? false : undefined;
  const pageRaw = typeof sp.hal === "string" ? Number(sp.hal) : 1;
  const page = Number.isInteger(pageRaw) && pageRaw > 0 ? pageRaw : 1;

  const [data, t, tc] = await Promise.all([
    listAdminUsers({ q, role, isActive, page }),
    getTranslations("dashboardAdmin.users"),
    getTranslations("dashboard.common"),
  ]);
  const en = locale === "en";

  return (
    <div>
      <PageHeader title={t("title")} subtitle={t("subtitle")} />

      <form
        action={getPathname({ href: "/dashboard/pengguna", locale })}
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
          name="peran"
          aria-label={t("colRole")}
          defaultValue={role ?? ""}
          className="h-11 rounded-full border border-input bg-white px-4 text-sm"
        >
          <option value="">{t("allRoles")}</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <select
          name="status"
          aria-label={t("colStatus")}
          defaultValue={statusRaw}
          className="h-11 rounded-full border border-input bg-white px-4 text-sm"
        >
          <option value="">{t("allStatuses")}</option>
          <option value="aktif">{t("active")}</option>
          <option value="nonaktif">{t("inactive")}</option>
        </select>
        <Button type="submit" size="sm">
          {tc("filter")}
        </Button>
        <Button asChild variant="ghost" size="sm">
          <Link href="/dashboard/pengguna">{tc("reset")}</Link>
        </Button>
      </form>

      <UsersManager
        currentUserId={admin.id}
        agencies={data.agencies.map((a) => ({ id: a.id, name: en ? a.nameEn : a.nameId }))}
        users={data.users.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          agencyId: u.agencyId,
          isActive: u.isActive,
          agencyName: u.agency ? (en ? u.agency.nameEn : u.agency.nameId) : null,
        }))}
      />

      <Pagination
        pathname="/dashboard/pengguna"
        query={{
          q: q || undefined,
          peran: role,
          status: statusRaw || undefined,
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
