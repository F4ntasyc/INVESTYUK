import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ForgotForm } from "@/components/auth/forgot-form";
import { container } from "@/components/site/container";
import { routing } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/lupa-password">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "auth" });
  return { title: t("forgotTitle"), robots: { index: false } };
}

export default async function LupaPasswordPage({
  params,
}: PageProps<"/[locale]/lupa-password">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("auth");

  return (
    <div className={`${container} flex justify-center py-12 lg:py-16`}>
      <div className="w-full max-w-md rounded-card border border-border bg-white p-6 shadow-card sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight">{t("forgotTitle")}</h1>
        <p className="mt-2 mb-6 text-sm text-text-2">{t("forgotIntro")}</p>
        <ForgotForm />
      </div>
    </div>
  );
}
