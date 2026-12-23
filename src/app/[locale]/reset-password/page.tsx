import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ResetForm } from "@/components/auth/reset-form";
import { container } from "@/components/site/container";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/reset-password">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "auth" });
  return { title: t("resetTitle"), robots: { index: false } };
}

export default async function ResetPasswordPage({
  params,
  searchParams,
}: PageProps<"/[locale]/reset-password">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token.trim() : "";
  const t = await getTranslations("auth");

  return (
    <div className={`${container} flex justify-center py-12 lg:py-16`}>
      <div className="w-full max-w-md rounded-card border border-border bg-white p-6 shadow-card sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight">{t("resetTitle")}</h1>
        <p className="mt-2 mb-6 text-sm text-text-2">{t("resetIntro")}</p>
        {token ? (
          <ResetForm token={token} />
        ) : (
          <div className="space-y-4">
            <p role="alert" className="rounded-xl bg-tint-pink px-4 py-3 text-sm font-medium text-icon-pink">
              {t("resetInvalidToken")}
            </p>
            <Button asChild variant="outline" className="w-full">
              <Link href="/lupa-password">{t("resetRequestAgain")}</Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
