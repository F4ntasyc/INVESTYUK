import { ArrowRight, CheckCircle2 } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FaqAccordion } from "@/components/content/faq-accordion";
import { container } from "@/components/site/container";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getProceduresData } from "@/lib/data/content";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/prosedur">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "content.procedure" });
  return { title: t("title") };
}

export default async function ProsedurPage({
  params,
}: PageProps<"/[locale]/prosedur">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const [t, data] = await Promise.all([
    getTranslations("content.procedure"),
    getProceduresData(locale),
  ]);
  const checklist = t.raw("checklistItems") as string[];

  return (
    <div className={`${container} py-12 lg:py-16`}>
      <div className="max-w-3xl">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1>
        <p className="mt-3 text-base leading-relaxed text-text-2">{t("intro")}</p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-navy">{t("stepsTitle")}</h2>
          <ol className="space-y-4">
            {data.steps.map((step) => (
              <li
                key={step.id}
                className="flex gap-4 rounded-card border border-border bg-white p-5 shadow-card"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-extrabold text-white tabular-nums">
                  {step.order}
                </span>
                <div>
                  <p className="text-xs font-semibold tracking-wider text-blue uppercase">
                    {t("stepLabel", { num: step.order })}
                  </p>
                  <h3 className="mt-0.5 text-lg font-bold text-navy">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-text">{step.content}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <aside className="space-y-6">
          <div className="rounded-card border border-border bg-white p-6 shadow-card">
            <h2 className="text-xl font-bold text-navy">{t("checklistTitle")}</h2>
            <ul className="mt-4 space-y-3">
              {checklist.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-text">
                  <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-icon-green" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-card bg-navy p-6 text-white">
            <h2 className="text-xl font-bold">{t("ctaTitle")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">{t("ctaBody")}</p>
            <Button asChild className="mt-5">
              <Link href="/inquiry">
                {t("ctaButton")}
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          </div>
        </aside>
      </div>

      {data.faqs.length > 0 ? (
        <section className="mt-14 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-bold text-navy">{t("faqTitle")}</h2>
            <Link href="/faq" className="text-sm font-semibold text-blue hover:underline">
              {t("seeAllFaq")}
            </Link>
          </div>
          <FaqAccordion items={data.faqs} />
        </section>
      ) : null}
    </div>
  );
}
