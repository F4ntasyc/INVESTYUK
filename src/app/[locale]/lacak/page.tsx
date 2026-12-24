import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PanggungLacak } from "@/components/inquiry/panggung-lacak";
import { routing } from "@/i18n/routing";
import { rapiKode } from "@/lib/inquiry/kode";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/lacak">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "track" });
  return { title: t("title"), description: t("intro") };
}

export default async function LacakPage({
  params,
  searchParams,
}: PageProps<"/[locale]/lacak">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const { kode } = await searchParams;

  return (
    <div className="halaman">
      <PanggungLacak kodeAwal={typeof kode === "string" ? rapiKode(kode.slice(0, 40)) : ""} />
    </div>
  );
}
