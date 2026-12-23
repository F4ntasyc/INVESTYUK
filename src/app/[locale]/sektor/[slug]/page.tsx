import { ArrowLeft, Building2, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { container } from "@/components/site/container";
import { OpportunityCard } from "@/components/site/opportunity-card";
import { SectorIcon } from "@/components/site/sector-icon";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getSectorDetail } from "@/lib/data/content";
import { sectorColorClasses } from "@/lib/sector-colors";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/sektor/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const sector = await getSectorDetail(locale, slug);
  if (!sector) return {};
  return { title: sector.name, description: sector.description };
}

export default async function SektorDetailPage({
  params,
}: PageProps<"/[locale]/sektor/[slug]">) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const [sector, t, tb] = await Promise.all([
    getSectorDetail(locale, slug),
    getTranslations("content.sectors"),
    getTranslations("content.breadcrumb"),
  ]);
  if (!sector) notFound();

  return (
    <div className={`${container} py-10 lg:py-14`}>
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-sm text-text-2">
        <Link href="/" className="hover:text-blue">
          {tb("home")}
        </Link>
        <ChevronRight aria-hidden className="size-4" />
        <Link href="/sektor" className="hover:text-blue">
          {tb("sectors")}
        </Link>
        <ChevronRight aria-hidden className="size-4" />
        <span className="font-medium text-navy" aria-current="page">
          {sector.name}
        </span>
      </nav>

      <header className="rounded-card border border-border bg-white p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <span
              className={`flex size-14 shrink-0 items-center justify-center rounded-2xl ${sectorColorClasses[sector.color]}`}
            >
              <SectorIcon name={sector.icon} className="size-7" />
            </span>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
                {sector.name}
              </h1>
              <p className="mt-2 max-w-2xl text-base leading-relaxed text-text-2">
                {sector.description}
              </p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/sektor">
              <ArrowLeft aria-hidden />
              {t("backAll")}
            </Link>
          </Button>
        </div>

        <div className="mt-6 flex items-center gap-3 rounded-xl bg-section px-4 py-3 text-sm">
          <Building2 aria-hidden className="size-4 shrink-0 text-blue" />
          <span className="text-text-2">{t("agencyLabel")}:</span>
          <span className="font-semibold text-navy">{sector.agency.name}</span>
        </div>
      </header>

      <section className="mt-10 space-y-5">
        <h2 className="text-2xl font-bold text-navy">
          {t("opportunitiesTitle", { name: sector.name })}
        </h2>

        {sector.opportunities.length === 0 ? (
          <p className="rounded-card border border-dashed border-border bg-section p-8 text-text-2">
            {t("empty")}
          </p>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {sector.opportunities.map((card) => (
              <li key={card.id} className="flex">
                <OpportunityCard opportunity={card} className="w-full" />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
