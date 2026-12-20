import { SlidersHorizontal, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CompareBar } from "@/components/listing/compare-bar";
import { container } from "@/components/site/container";
import { OpportunityCard } from "@/components/site/opportunity-card";
import { Button } from "@/components/ui/button";
import { getPathname, Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import {
  getRecommendOptions,
  recommendOpportunities,
  type BudgetRange,
} from "@/lib/data/opportunities";
import type { RecommendPriority } from "@/lib/recommend/score";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/rekomendasi">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "recommendPage" });
  return { title: t("title") };
}

function toArray(val: string | string[] | undefined): string[] {
  if (!val) return [];
  return (Array.isArray(val) ? val : [val]).map((s) => s.trim()).filter(Boolean);
}

const VALID_BUDGETS: BudgetRange[] = ["kecil", "menengah", "besar"];
const VALID_PRIORITIES: RecommendPriority[] = ["payback", "roi", "jobs"];

export default async function RekomendasiPage({
  params,
  searchParams,
}: PageProps<"/[locale]/rekomendasi">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const sp = await searchParams;
  const sectors = toArray(sp.sektor);
  const districts = toArray(sp.kecamatan);
  const budget = VALID_BUDGETS.find((b) => b === sp.modal);
  const priority = VALID_PRIORITIES.find((p) => p === sp.prioritas);

  const [t, options, results] = await Promise.all([
    getTranslations("recommendPage"),
    getRecommendOptions(locale),
    recommendOpportunities(locale, {
      sectors,
      districts,
      budget,
      priority,
      limit: 6,
    }),
  ]);

  const formAction = getPathname({ href: "/rekomendasi", locale });

  return (
    <div className={`${container} py-12 pb-24 lg:py-16`}>
      <div className="max-w-3xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-tint-blue px-3 py-1 text-xs font-semibold text-icon-blue">
          <Sparkles aria-hidden className="size-3.5" />
          Rule-Based Scoring
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
          {t("title")}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-text-2">{t("intro")}</p>
      </div>

      <form
        action={formAction}
        method="get"
        className="mt-8 space-y-6 rounded-card border border-border bg-white p-6 shadow-card"
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <fieldset className="space-y-2">
            <legend className="text-sm font-bold text-navy">{t("sector")}</legend>
            <div className="flex flex-wrap gap-2">
              {options.sectors.map((s) => (
                <label
                  key={s.value}
                  className="inline-flex min-h-touch cursor-pointer items-center gap-2 rounded-full border border-border bg-section px-3.5 text-sm font-medium text-navy has-[:checked]:border-blue has-[:checked]:bg-tint-blue-soft"
                >
                  <input
                    type="checkbox"
                    name="sektor"
                    value={s.value}
                    defaultChecked={sectors.includes(s.value)}
                    className="size-4 accent-blue"
                  />
                  {s.label}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="text-sm font-bold text-navy">{t("district")}</legend>
            <div className="flex flex-wrap gap-2">
              {options.districts.map((d) => (
                <label
                  key={d.value}
                  className="inline-flex min-h-touch cursor-pointer items-center gap-2 rounded-full border border-border bg-section px-3.5 text-sm font-medium text-navy has-[:checked]:border-blue has-[:checked]:bg-tint-blue-soft"
                >
                  <input
                    type="checkbox"
                    name="kecamatan"
                    value={d.value}
                    defaultChecked={districts.includes(d.value)}
                    className="size-4 accent-blue"
                  />
                  {d.label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="grid gap-6 border-t border-border pt-6 md:grid-cols-2">
          <fieldset className="space-y-2">
            <legend className="text-sm font-bold text-navy">{t("budget")}</legend>
            <div className="flex flex-wrap gap-2">
              {[
                { value: "", label: t("budgetAll") },
                { value: "kecil", label: t("budgetSmall") },
                { value: "menengah", label: t("budgetMedium") },
                { value: "besar", label: t("budgetLarge") },
              ].map((opt) => (
                <label
                  key={opt.value || "all"}
                  className="inline-flex min-h-touch cursor-pointer items-center gap-2 rounded-full border border-border bg-section px-3.5 text-sm font-medium text-navy has-[:checked]:border-blue has-[:checked]:bg-tint-blue-soft"
                >
                  <input
                    type="radio"
                    name="modal"
                    value={opt.value}
                    defaultChecked={(budget ?? "") === opt.value}
                    className="size-4 accent-blue"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="text-sm font-bold text-navy">{t("priority")}</legend>
            <div className="flex flex-wrap gap-2">
              {[
                { value: "", label: t("priorityNone") },
                { value: "payback", label: t("priorityPayback") },
                { value: "roi", label: t("priorityRoi") },
                { value: "jobs", label: t("priorityJobs") },
              ].map((opt) => (
                <label
                  key={opt.value || "none"}
                  className="inline-flex min-h-touch cursor-pointer items-center gap-2 rounded-full border border-border bg-section px-3.5 text-sm font-medium text-navy has-[:checked]:border-blue has-[:checked]:bg-tint-blue-soft"
                >
                  <input
                    type="radio"
                    name="prioritas"
                    value={opt.value}
                    defaultChecked={(priority ?? "") === opt.value}
                    className="size-4 accent-blue"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
          <p className="text-xs text-text-2">{t("weightsNote")}</p>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href="/rekomendasi">{t("reset")}</Link>
            </Button>
            <Button type="submit">
              <SlidersHorizontal aria-hidden />
              {t("submit")}
            </Button>
          </div>
        </div>
      </form>

      <section className="mt-10 space-y-5">
        <h2 className="text-xl font-bold text-navy">
          {t("resultsTitle", { count: results.length })}
        </h2>

        {results.length === 0 ? (
          <div className="rounded-card border border-dashed border-border bg-section p-8">
            <h3 className="text-lg font-bold">{t("emptyTitle")}</h3>
            <p className="mt-2 text-text-2">{t("emptyBody")}</p>
          </div>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {results.map(({ card, reason, scorePercent }) => (
              <li key={card.id} className="flex flex-col gap-2">
                <OpportunityCard
                  opportunity={card}
                  reason={`${t("scoreLabel", { score: scorePercent })} · ${reason}`}
                  className="w-full flex-1"
                />
              </li>
            ))}
          </ul>
        )}

        <p className="rounded-xl bg-section px-4 py-3 text-xs text-text-2">
          {t("disclaimer")}
        </p>
      </section>

      <CompareBar />
    </div>
  );
}
