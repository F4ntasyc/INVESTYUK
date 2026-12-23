"use server";

import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import {
  recommendOpportunities,
  type BudgetRange,
  type OpportunityCardData,
} from "@/lib/data/opportunities";
import type { KontribusiSkor, RecommendPriority } from "@/lib/recommend/score";

export type RecommendPilihan = {
  sector?: string;
  district?: string;
  budget?: BudgetRange;
  priority?: RecommendPriority;
};

/** `pilihan` ikut dikembalikan supaya form tanpa JavaScript tetap menampilkan pilihannya. */
export type RecommendState = { pilihan: RecommendPilihan } & (
  | { status: "error" }
  | {
      status: "ok";
      items: {
        card: OpportunityCardData;
        reason: string;
        scorePercent: number;
        rincian: KontribusiSkor[];
      }[];
    }
);

const SLUG = /^[a-z0-9-]{1,80}$/;
const BUDGETS: BudgetRange[] = ["kecil", "menengah", "besar"];
const PRIORITIES: RecommendPriority[] = ["payback", "roi", "jobs"];

function pickSlug(value: FormDataEntryValue | null): string | undefined {
  return typeof value === "string" && value !== "all" && SLUG.test(value)
    ? value
    : undefined;
}

export async function recommendAction(
  _prev: RecommendState,
  formData: FormData,
): Promise<RecommendState> {
  const rawLocale = formData.get("locale");
  const locale = hasLocale(routing.locales, rawLocale)
    ? rawLocale
    : routing.defaultLocale;
  const budgetRaw = formData.get("budget");
  const priorityRaw = formData.get("priority");
  const pilihan: RecommendPilihan = {
    sector: pickSlug(formData.get("sector")),
    district: pickSlug(formData.get("district")),
    budget: BUDGETS.find((b) => b === budgetRaw),
    priority: PRIORITIES.find((p) => p === priorityRaw),
  };

  try {
    const results = await recommendOpportunities(locale, {
      ...pilihan,
      limit: 6,
    });
    return {
      status: "ok",
      pilihan,
      items: results.map(({ card, reason, scorePercent, rincian }) => ({
        card,
        reason,
        scorePercent,
        rincian,
      })),
    };
  } catch (error) {
    console.error("[recommend]", error);
    return { status: "error", pilihan };
  }
}
