"use server";

import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { recommendOpportunities, type BudgetRange } from "@/lib/data/opportunities";
import { formatNumber } from "@/lib/format";
import { poinKriteria } from "@/lib/recommend/poin";
import type { RecommendPriority } from "@/lib/recommend/score";
import type { FaktaUtama, Tanda } from "@/lib/recommend/tanda";

export type RecommendPilihan = {
  sector?: string;
  district?: string;
  budget?: BudgetRange;
  priority?: RecommendPriority;
};

/** Satu baris hasil. Angkanya sudah diformat di server, sesuai bahasa. */
export type HasilRekomendasi = {
  id: number;
  slug: string;
  judul: string;
  kecamatan: string;
  kecamatanSlug: string;
  nilai: string;
  /** "32%" */
  roi: string;
  /** "3,1 tahun" */
  balikModal: string;
  skor: number;
  /** false bila semua pilihan dikosongkan: urutannya ada, tetapi tidak ada yang dinilai. */
  dinilai: boolean;
  tanda: Tanda[];
  fakta: FaktaUtama;
};

/** `pilihan` ikut dikembalikan supaya form tanpa JavaScript tetap menampilkan pilihannya. */
export type RecommendState = { pilihan: RecommendPilihan } & (
  | { status: "error" }
  | { status: "ok"; items: HasilRekomendasi[] }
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
    const [t, results] = await Promise.all([
      getTranslations({ locale, namespace: "peluang.card" }),
      recommendOpportunities(locale, { ...pilihan, limit: 6 }),
    ]);
    return {
      status: "ok",
      pilihan,
      items: results.map(({ card, scorePercent, rincian, tanda, fakta }) => ({
        id: card.id,
        slug: card.slug,
        judul: card.title,
        kecamatan: card.districtName,
        kecamatanSlug: card.districtSlug,
        nilai: card.valueShort,
        roi: `${formatNumber(card.estRoiPercent, locale)}%`,
        balikModal: t("years", { n: card.paybackYears }),
        skor: scorePercent,
        dinilai: poinKriteria(rincian, scorePercent) !== null,
        tanda,
        fakta,
      })),
    };
  } catch (error) {
    console.error("[recommend]", error);
    return { status: "error", pilihan };
  }
}
