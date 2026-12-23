import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CompareView } from "@/components/listing/compare-view";
import { container } from "@/components/site/container";
import { routing } from "@/i18n/routing";
import { getOpportunitiesByIds } from "@/lib/data/opportunities";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/bandingkan">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "compare" });
  return { title: t("title") };
}

export default async function BandingkanPage({
  params,
  searchParams,
}: PageProps<"/[locale]/bandingkan">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const sp = await searchParams;
  const rawIds = typeof sp.ids === "string" ? sp.ids : "";
  const ids = rawIds
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, 3);

  const [t, items] = await Promise.all([
    getTranslations("compare"),
    ids.length > 0 ? getOpportunitiesByIds(locale, ids) : Promise.resolve([]),
  ]);

  return (
    <div className={`${container} py-12 lg:py-16`}>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1>
      <p className="mt-3 mb-8 max-w-2xl text-base text-text-2">{t("intro")}</p>
      <CompareView initialItems={items} hasQueryIds={ids.length > 0} />
    </div>
  );
}
