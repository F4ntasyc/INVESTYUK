import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FaqAccordion } from "@/components/content/faq-accordion";
import { container } from "@/components/site/container";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getFaqs } from "@/lib/data/content";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/faq">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "content.faq" });
  return { title: t("title") };
}

export default async function FaqPage({ params }: PageProps<"/[locale]/faq">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const [t, faqs] = await Promise.all([
    getTranslations("content.faq"),
    getFaqs(locale),
  ]);

  return (
    <div className={`${container} py-12 lg:py-16`}>
      <div className="mx-auto max-w-3xl space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1>
          <p className="mt-3 text-base leading-relaxed text-text-2">{t("intro")}</p>
        </div>

        <FaqAccordion items={faqs} searchable />

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-card bg-section p-6">
          <h2 className="text-lg font-bold text-navy">{t("ctaTitle")}</h2>
          <Button asChild>
            <Link href="/inquiry">{t("ctaButton")}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
