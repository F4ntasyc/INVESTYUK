import { AlertTriangle } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { container } from "@/components/site/container";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/syarat">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "legal.terms" });
  return { title: t("title") };
}

const SECTION_KEYS = ["purpose", "ai", "fictional", "conduct", "contact"] as const;

export default async function SyaratPage({ params }: PageProps<"/[locale]/syarat">) {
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
            {t("terms.title")}
          </h1>
          <p className="text-base leading-relaxed text-text-2">{t("terms.intro")}</p>
          <p className="rounded-xl border border-tint-orange bg-tint-orange/40 px-4 py-3 text-sm text-navy">
            {t("draftNotice")}
          </p>
        </header>

        <div className="space-y-6 rounded-card border border-border bg-white p-6 shadow-card sm:p-8">
          {SECTION_KEYS.map((key) => (
            <section key={key} className="space-y-2">
              <h2 className="text-xl font-bold text-navy">
                {t(`terms.sections.${key}.title`)}
              </h2>
              <p className="text-base leading-relaxed text-text">
                {t(`terms.sections.${key}.body`)}
              </p>
            </section>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/kebijakan-privasi">{t("terms.ctaPrivacy")}</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/inquiry">{t("terms.ctaInquiry")}</Link>
          </Button>
        </div>
      </article>
    </div>
  );
}
