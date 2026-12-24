import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { HalamanLegal } from "@/components/content/halaman-legal";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/syarat">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "legal.terms" });
  return { title: t("title"), description: t("intro") };
}

const BAGIAN = ["purpose", "ai", "fictional", "conduct", "contact"] as const;

export default async function SyaratPage({ params }: PageProps<"/[locale]/syarat">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("legal.terms");

  return (
    <HalamanLegal
      judul={t("title")}
      pengantar={t("intro")}
      bagian={BAGIAN.map((k) => ({
        id: k,
        judul: t(`sections.${k}.title`),
        isi: t(`sections.${k}.body`),
      }))}
    >
      <p className="legal-tautan">
        <Link className="tautan" href="/kebijakan-privasi">
          {t("ctaPrivacy")}
        </Link>
        <Link className="tautan" href="/inquiry">
          {t("ctaInquiry")}
        </Link>
      </p>
    </HalamanLegal>
  );
}
