import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AccountPanel } from "@/components/auth/account-panel";
import { container } from "@/components/site/container";
import { redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { requireRole } from "@/lib/auth/session";
import { getAccountOverview } from "@/lib/data/account";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/akun">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "auth.account" });
  return { title: t("title"), robots: { index: false } };
}

export default async function AkunPage({ params }: PageProps<"/[locale]/akun">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const sessionUser = await requireRole(["INVESTOR", "DINAS", "ADMIN"], {
    locale,
    next: "/akun",
  });
  const overview = await getAccountOverview(sessionUser.id, locale);
  if (!overview) redirect({ href: "/masuk", locale });

  return (
    <div className={`${container} py-12 lg:py-16`}>
      <AccountPanel
        user={overview!.user}
        inquiries={overview!.inquiries}
        saved={overview!.saved}
      />
    </div>
  );
}
