import { AlertTriangle } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DeletionRequestForm } from "@/components/inquiry/deletion-request-form";
import { container } from "@/components/site/container";
import { routing } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/kebijakan-privasi">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "legal.privacy" });
  return { title: t("title") };
}

const SECTION_KEYS = ["data", "purpose", "protection", "retention", "rights"] as const;

export default async function KebijakanPrivasiPage({
  params,
}: PageProps<"/[locale]/kebijakan-privasi">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("legal");

  return (
    <div className={`${container} py-12 lg:py-16`}>
      <article className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-tint-orange px-3 py-1 text-xs font-semibold text-icon-orange">
              <AlertTriangle aria-hidden className="size-3.5" />
              {t("draftBadge")}
            </span>
            <span className="text-xs text-text-2">{t("updatedAt")}</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            {t("privacy.title")}
          </h1>
          <p className="text-base leading-relaxed text-text-2">{t("privacy.intro")}</p>
          <p className="rounded-xl border border-tint-orange bg-tint-orange/40 px-4 py-3 text-sm text-navy">
            {t("draftNotice")}
          </p>
        </header>

        <div className="space-y-6 rounded-card border border-border bg-white p-6 shadow-card sm:p-8">
          {SECTION_KEYS.map((key) => (
            <section key={key} className="space-y-2">
              <h2 className="text-xl font-bold text-navy">
                {t(`privacy.sections.${key}.title`)}
              </h2>
              <p className="text-base leading-relaxed text-text">
                {t(`privacy.sections.${key}.body`)}
              </p>
            </section>
          ))}
        </div>

        <section
          id="hapus-data"
          className="space-y-4 rounded-card border border-border bg-white p-6 shadow-card sm:p-8"
        >
          <h2 className="text-2xl font-bold text-navy">{t("privacy.deletion.title")}</h2>
          <p className="text-sm leading-relaxed text-text-2">
            {t("privacy.deletion.intro")}
          </p>
          <DeletionRequestForm />
        </section>
      </article>
    </div>
  );
}
