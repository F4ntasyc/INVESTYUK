import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DaftarFaq } from "@/components/content/daftar-faq";
import { TAUTAN_FAQ } from "@/config/faq";
import { routing } from "@/i18n/routing";
import { getFaqs } from "@/lib/data/content";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/faq">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "content.faq" });
  return { title: t("title"), description: t("intro") };
}

export default async function FaqPage({ params }: PageProps<"/[locale]/faq">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const [t, faqs] = await Promise.all([getTranslations("content.faq"), getFaqs(locale)]);

  return (
    <div className="halaman">
      <DaftarFaq
        items={faqs.map((f) => {
          const tautan = TAUTAN_FAQ[f.key];
          return {
            id: f.id,
            tanya: f.question,
            jawab: f.answer,
            tautan: tautan ? { href: tautan.href, teks: t(`links.${tautan.teks}`) } : null,
          };
        })}
        kepala={
          <>
            <h1>{t("title")}</h1>
            <p className="pengantar">{t("intro")}</p>
          </>
        }
      />
    </div>
  );
}
