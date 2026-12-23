import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { container } from "@/components/site/container";
import { SectorIcon } from "@/components/site/sector-icon";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getSectorsWithCounts } from "@/lib/data/content";
import { sectorColorClasses } from "@/lib/sector-colors";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/sektor">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "content.sectors" });
  return { title: t("title") };
}

export default async function SektorListPage({
  params,
}: PageProps<"/[locale]/sektor">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const [t, sectors] = await Promise.all([
    getTranslations("content.sectors"),
    getSectorsWithCounts(locale),
  ]);

  return (
    <div className={`${container} py-12 lg:py-16`}>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-text-2">{t("intro")}</p>

      <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {sectors.map((s) => (
          <li key={s.id}>
            <Link
              href={`/sektor/${s.slug}`}
              className="group flex h-full flex-col rounded-card border border-border bg-white p-6 shadow-card transition-shadow hover:shadow-card-hover focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
            >
              <div className="flex items-start justify-between gap-3">
                <span
                  className={`flex size-12 items-center justify-center rounded-2xl ${sectorColorClasses[s.color]}`}
                >
                  <SectorIcon name={s.icon} className="size-6" />
                </span>
                <span className="rounded-full bg-section px-3 py-1 text-xs font-semibold text-navy tabular-nums">
                  {t("count", { count: s.opportunityCount })}
                </span>
              </div>
              <h2 className="mt-5 text-xl font-bold text-navy group-hover:text-blue">
                {s.name}
              </h2>
              <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-text-2">
                {s.description}
              </p>
              <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-sm font-semibold text-blue">
                <span className="truncate pr-2 text-xs font-medium text-text-2">
                  {s.agencyName}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1">
                  {t("explore")}
                  <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
