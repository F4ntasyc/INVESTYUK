import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { routing } from "@/i18n/routing";
import { requireRole, STAFF_ROLES } from "@/lib/auth/session";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const user = await requireRole(STAFF_ROLES, { locale, next: "/dashboard" });

  return (
    // Semua pesan, termasuk milik dashboard yang tidak dikirim layout publik.
    <NextIntlClientProvider>
      <DashboardShell user={{ name: user.name ?? "", email: user.email, role: user.role }}>
        {children}
      </DashboardShell>
    </NextIntlClientProvider>
  );
}
