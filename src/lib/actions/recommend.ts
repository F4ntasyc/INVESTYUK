"use server";

import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import {
  recommendOpportunities,
  type BudgetRange,
  type OpportunityCardData,
} from "@/lib/data/opportunities";
import type { RecommendPriority } from "@/lib/recommend/score";

export type RecommendState =
  | { status: "idle" }
  | { status: "error" }
  | { status: "empty" }
  | {
      status: "ok";
      items: { card: OpportunityCardData; reason: string; scorePercent?: number }[];
    };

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

  try {
    const results = await recommendOpportunities(locale, {
      sector: pickSlug(formData.get("sector")),
      district: pickSlug(formData.get("district")),
      budget: BUDGETS.find((b) => b === budgetRaw),
      priority: PRIORITIES.find((p) => p === priorityRaw),
      limit: 3,
    });
    if (results.length === 0) return { status: "empty" };

    return {
      status: "ok",
      items: results.map(({ card, reason, scorePercent }) => ({
        card,
        reason,
        scorePercent,
      })),
    };
  } catch (error) {
    console.error("[recommend]", error);
    return { status: "error" };
  }
}
