import { ArrowLeft, ChevronRight, Clock } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MarkdownView } from "@/components/content/markdown-view";
import { container } from "@/components/site/container";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getArticleDetail } from "@/lib/data/content";
import { parseMarkdown } from "@/lib/markdown";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/edukasi/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const article = await getArticleDetail(locale, slug);
  if (!article) return {};
  return { title: article.title, description: article.excerpt };
}

export default async function EdukasiDetailPage({
  params,
}: PageProps<"/[locale]/edukasi/[slug]">) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const [article, t, tb] = await Promise.all([
    getArticleDetail(locale, slug),
    getTranslations("content.education"),
    getTranslations("content.breadcrumb"),
  ]);
  if (!article) notFound();

  const headings = parseMarkdown(article.content).filter(
    (b): b is Extract<typeof b, { type: "heading" }> => b.type === "heading" && b.level === 2,
  );
  const dateFmt = new Intl.DateTimeFormat(locale === "en" ? "en-US" : "id-ID", {
    dateStyle: "long",
  });

  return (
    <div className={`${container} py-10 lg:py-14`}>
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-text-2">
        <Link href="/" className="hover:text-blue">
          {tb("home")}
        </Link>
        <ChevronRight aria-hidden className="size-4" />
        <Link href="/edukasi" className="hover:text-blue">
          {tb("education")}
        </Link>
        <ChevronRight aria-hidden className="size-4" />
        <span className="font-medium text-navy" aria-current="page">
          {article.title}
        </span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1fr_280px]">
        <article className="min-w-0 space-y-6 rounded-card border border-border bg-white p-6 shadow-card sm:p-10">
          <header className="space-y-3 border-b border-border pb-6">
            <div className="flex flex-wrap items-center gap-3 text-xs text-text-2">
              {article.category ? (
                <span className="rounded-full bg-tint-blue px-3 py-1 font-semibold text-icon-blue">
                  {t(`categories.${article.category as "dasar"}`)}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock aria-hidden className="size-3.5" />
                {t("readingTime", { minutes: article.readingMinutes })}
              </span>
              {article.publishedAt ? (
                <span>{dateFmt.format(new Date(article.publishedAt))}</span>
              ) : null}
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
              {article.title}
            </h1>
            {article.excerpt ? (
              <p className="text-lg leading-relaxed text-text-2">{article.excerpt}</p>
            ) : null}
          </header>

          <MarkdownView content={article.content} />

          <div className="border-t border-border pt-6">
            <Button asChild variant="outline">
              <Link href="/edukasi">
                <ArrowLeft aria-hidden />
                {t("backList")}
              </Link>
            </Button>
          </div>
        </article>

        <aside className="space-y-6">
          {headings.length > 0 ? (
            <nav
              aria-label={t("tocTitle")}
              className="rounded-card border border-border bg-white p-5 shadow-card"
            >
              <h2 className="text-sm font-bold text-navy">{t("tocTitle")}</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {headings.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} className="text-text-2 hover:text-blue hover:underline">
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}

          {article.related.length > 0 ? (
            <div className="rounded-card border border-border bg-white p-5 shadow-card">
              <h2 className="text-sm font-bold text-navy">{t("relatedTitle")}</h2>
              <ul className="mt-3 divide-y divide-border text-sm">
                {article.related.map((r) => (
                  <li key={r.id} className="py-2.5 first:pt-0 last:pb-0">
                    <Link
                      href={`/edukasi/${r.slug}`}
                      className="font-medium text-navy hover:text-blue hover:underline"
                    >
                      {r.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
