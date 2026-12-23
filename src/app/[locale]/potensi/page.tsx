import { ArrowRight, MapPin } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { container } from "@/components/site/container";
import { SectorIcon } from "@/components/site/sector-icon";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getPotensiData } from "@/lib/data/content";
import { formatNumber } from "@/lib/format";
import { sectorColorClasses } from "@/lib/sector-colors";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/potensi">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "content.potensi" });
  return { title: t("title") };
}

export default async function PotensiPage({
  params,
}: PageProps<"/[locale]/potensi">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const [t, data] = await Promise.all([
    getTranslations("content.potensi"),
    getPotensiData(locale),
  ]);
  const zones = t.raw("zones") as { title: string; desc: string }[];

  const statItems = [
    { label: t("statOpps"), value: data.stats.opportunities },
    { label: t("statSectors"), value: data.stats.sectors },
    { label: t("statDistricts"), value: data.stats.districts },
    { label: t("statInquiries"), value: data.stats.inquiries },
  ];

  return (
    <div className={`${container} space-y-14 py-12 lg:py-16`}>
      <header className="max-w-3xl space-y-4">
        <span className="inline-flex rounded-full bg-tint-orange px-3 py-1 text-xs font-semibold text-icon-orange">
          {t("fictionalBadge")}
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1>
        <p className="text-base leading-relaxed text-text-2">{t("intro")}</p>
      </header>

      <section aria-label={t("statsTitle")} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statItems.map((item) => (
          <div
            key={item.label}
            className="rounded-card border border-border bg-white p-6 shadow-card"
          >
            <p className="text-3xl font-extrabold text-navy tabular-nums">
              {formatNumber(item.value, locale)}
            </p>
            <p className="mt-1 text-sm text-text-2">{item.label}</p>
          </div>
        ))}
      </section>

      <section className="space-y-5">
        <h2 className="text-2xl font-bold text-navy">{t("zonesTitle")}</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {zones.map((z) => (
            <div key={z.title} className="rounded-card border border-border bg-section p-6">
              <MapPin aria-hidden className="size-6 text-blue" />
              <h3 className="mt-3 text-lg font-bold text-navy">{z.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-text-2">{z.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="text-2xl font-bold text-navy">{t("sectorsTitle")}</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {data.sectors.map((s) => (
            <li key={s.id}>
              <Link
                href={`/sektor/${s.slug}`}
                className="flex items-center gap-3 rounded-card border border-border bg-white p-4 shadow-card transition-shadow hover:shadow-card-hover"
              >
                <span
                  className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${sectorColorClasses[s.color]}`}
                >
                  <SectorIcon name={s.icon} className="size-5" />
                </span>
                <span className="font-bold text-navy">{s.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-card bg-navy p-8 text-white">
        <h2 className="text-2xl font-bold">{t("ctaTitle")}</h2>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/peluang">
              {t("ctaBrowse")}
              <ArrowRight aria-hidden />
            </Link>
          </Button>
          <Button asChild variant="outline" className="border-white bg-transparent text-white hover:bg-white/10 hover:text-white">
            <Link href="/rekomendasi">{t("ctaRecommend")}</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
