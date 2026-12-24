import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { AksesCepat } from "@/components/home/akses-cepat";
import { AlurInquiry } from "@/components/home/alur-inquiry";
import { Edukasi } from "@/components/home/edukasi";
import { Hero } from "@/components/home/hero";
import { PeluangPilihan } from "@/components/home/peluang-pilihan";
import { PitaAngka } from "@/components/home/pita-angka";
import { Rekomendasi } from "@/components/home/rekomendasi";
import { CompareBar } from "@/components/listing/compare-bar";
import { GulirHalus } from "@/components/site/gulir-halus";
import { routing } from "@/i18n/routing";

// Beranda (PRD FR-PUB-01). Membaca database, jadi dirender saat request:
// `connection()` menghentikan prerender saat build (build tidak butuh DB).
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  return (
    <div className="beranda">
      <Hero />
      <PitaAngka />
      <AksesCepat />
      <Rekomendasi />
      <PeluangPilihan />
      <AlurInquiry />
      <Edukasi />
      <CompareBar />
      <GulirHalus />
    </div>
  );
}
