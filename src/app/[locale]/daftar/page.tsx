import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RegisterForm } from "@/components/auth/register-form";
import { container } from "@/components/site/container";
import { redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth/session";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/daftar">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "auth" });
  return { title: t("registerTitle"), robots: { index: false } };
}

export default async function DaftarPage({ params }: PageProps<"/[locale]/daftar">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (user) redirect({ href: user.role === "INVESTOR" ? "/akun" : "/dashboard", locale });

  const t = await getTranslations("auth");

  return (
    <div className={`${container} flex justify-center py-12 lg:py-16`}>
      <div className="w-full max-w-md rounded-card border border-border bg-white p-6 shadow-card sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight">{t("registerTitle")}</h1>
        <p className="mt-2 mb-6 text-sm text-text-2">{t("registerIntro")}</p>
        <RegisterForm />
      </div>
    </div>
  );
}
