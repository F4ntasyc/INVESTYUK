import { ArrowRight, BookOpen, Clock } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { container } from "@/components/site/container";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getArticles } from "@/lib/data/content";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/edukasi">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "content.education" });
  return { title: t("title") };
}

export default async function EdukasiPage({
  params,
  searchParams,
}: PageProps<"/[locale]/edukasi">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const sp = await searchParams;
  const category = typeof sp.kategori === "string" && sp.kategori.trim() ? sp.kategori.trim() : undefined;
  const [t, data] = await Promise.all([
    getTranslations("content.education"),
    getArticles(locale, category),
  ]);

  const catLabel = (key: string) => {
    const allowed = ["dasar", "perizinan", "analisis", "kemitraan", "risiko", "daerah"];
    return allowed.includes(key)
      ? t(`categories.${key as "dasar"}`)
      : key;
  };

  const dateFmt = new Intl.DateTimeFormat(locale === "en" ? "en-US" : "id-ID", {
    dateStyle: "medium",
  });

  return (
    <div className={`${container} py-12 lg:py-16`}>
      <div className="max-w-3xl">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1>
        <p className="mt-3 text-base leading-relaxed text-text-2">{t("intro")}</p>
      </div>

      {data.categories.length > 0 ? (
        <div className="mt-8 flex flex-wrap gap-2">
          <Link
            href="/edukasi"
            className={`inline-flex min-h-touch items-center rounded-full border px-4 text-sm font-semibold ${
              !category
                ? "border-navy bg-navy text-white"
                : "border-border bg-white text-navy hover:bg-section"
            }`}
          >
            {t("allCategories")}
          </Link>
          {data.categories.map((cat) => (
            <Link
              key={cat}
              href={{ pathname: "/edukasi", query: { kategori: cat } }}
              className={`inline-flex min-h-touch items-center rounded-full border px-4 text-sm font-semibold ${
                category === cat
                  ? "border-blue bg-blue text-white"
                  : "border-border bg-white text-navy hover:bg-section"
              }`}
            >
              {catLabel(cat)}
            </Link>
          ))}
        </div>
      ) : null}

      {data.articles.length === 0 ? (
        <p className="mt-10 rounded-card border border-dashed border-border bg-section p-8 text-text-2">
          {t("empty")}
        </p>
      ) : (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.articles.map((a) => (
            <li key={a.id}>
              <Link
                href={`/edukasi/${a.slug}`}
                className="group flex h-full flex-col rounded-card border border-border bg-white p-6 shadow-card transition-shadow hover:shadow-card-hover focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-text-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-tint-blue px-2.5 py-1 font-semibold text-icon-blue">
                    <BookOpen aria-hidden className="size-3.5" />
                    {a.category ? catLabel(a.category) : t("title")}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock aria-hidden className="size-3.5" />
                    {t("readingTime", { minutes: a.readingMinutes })}
                  </span>
                </div>
                <h2 className="mt-4 text-lg font-bold text-navy group-hover:text-blue">
                  {a.title}
                </h2>
                <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-text-2">
                  {a.excerpt}
                </p>
                <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-xs">
                  <span className="text-text-2 tabular-nums">
                    {a.publishedAt ? dateFmt.format(new Date(a.publishedAt)) : ""}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-blue">
                    {t("readMore")}
                    <ArrowRight aria-hidden className="size-3.5" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
