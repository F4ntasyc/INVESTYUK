import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { HalamanLegal } from "@/components/content/halaman-legal";
import { DeletionRequestForm } from "@/components/inquiry/deletion-request-form";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/kebijakan-privasi">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "legal.privacy" });
  return { title: t("title"), description: t("intro") };
}

const BAGIAN = ["data", "purpose", "protection", "retention", "rights"] as const;

export default async function KebijakanPrivasiPage({
  params,
}: PageProps<"/[locale]/kebijakan-privasi">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("legal");

  return (
    <HalamanLegal
      judul={t("privacy.title")}
      pengantar={t("privacy.intro")}
      bagian={BAGIAN.map((k) => ({
        id: k,
        judul: t(`privacy.sections.${k}.title`),
        isi: t(`privacy.sections.${k}.body`),
      }))}
      tambahan={{ id: "hapus-data", teks: t("privacy.deletion.title") }}
    >
      <section id="hapus-data" className="legal-hapus" aria-labelledby="hapus-judul">
        <h2 id="hapus-judul">{t("privacy.deletion.title")}</h2>
        <p>{t("privacy.deletion.intro")}</p>
        <DeletionRequestForm />
      </section>
      <p className="legal-tautan">
        <Link className="tautan" href="/syarat">
          {t("terms.title")}
        </Link>
        <Link className="tautan" href="/inquiry">
          {t("terms.ctaInquiry")}
        </Link>
      </p>
    </HalamanLegal>
  );
}
