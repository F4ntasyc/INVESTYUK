import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LoginForm } from "@/components/auth/login-form";
import { container } from "@/components/site/container";
import { redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { safeNext } from "@/lib/auth/safe-next";
import { getCurrentUser } from "@/lib/auth/session";

export async function generateMetadata({ params }: PageProps<"/[locale]/masuk">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "auth" });
  return { title: t("loginTitle"), robots: { index: false } };
}

export default async function MasukPage({ params, searchParams }: PageProps<"/[locale]/masuk">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (user) redirect({ href: user.role === "INVESTOR" ? "/akun" : "/dashboard", locale });

  const sp = await searchParams;
  const next = safeNext(typeof sp.next === "string" ? sp.next : undefined) ?? undefined;
  const t = await getTranslations("auth");

  return (
    <div className={`${container} flex justify-center py-12 lg:py-16`}>
      <div className="w-full max-w-md rounded-card border border-border bg-white p-6 shadow-card sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight">{t("loginTitle")}</h1>
        <p className="mt-2 mb-6 text-sm text-text-2">{t("loginIntro")}</p>
        <LoginForm next={next} />
      </div>
    </div>
  );
}
