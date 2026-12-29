// Logika murni rekomendasi rule-based & kemiripan peluang (PRD 5.2 FR-AI-07 & FR-PUB-07).
// Deterministik, mudah diuji unit, dan tidak bergantung database.

import type { Locale } from "@/i18n/routing";
import { formatNumber } from "@/lib/format";

export type BudgetPreset = "kecil" | "menengah" | "besar";
export type RecommendPriority = "payback" | "roi" | "jobs";

export type RecommendPreferences = {
  sectors?: string[];
  districts?: string[];
  budget?: BudgetPreset;
  priority?: RecommendPriority;
};

export type ScorableOpportunity = {
  id: number;
  slug: string;
  sectorSlug: string;
  sectorName: string;
  districtSlug: string;
  districtName: string;
  investmentValue: bigint;
  estRoiPercent: number;
  paybackYears: number;
  landAreaHa: number | null;
  jobsEstimate: number | null;
  featured: boolean;
};

export type KriteriaSkor =
  | "sektor"
  | "modal"
  | "lokasi"
  | "prioritas"
  // Tanpa preferensi sama sekali:
  | "unggulan"
  | "roi"
  | "payback";

/** Sumbangan satu kriteria terhadap skor (0..1), dan sumbangan terbesarnya bila cocok penuh. */
export type KontribusiSkor = { kriteria: KriteriaSkor; nilai: number; penuh: number };

export type ScoredResult<T extends ScorableOpportunity> = {
  item: T;
  /** Skor kecocokan 0..1 */
  score: number;
  /** Persentase bulat 0..100 */
  scorePercent: number;
  reason: string;
  /** Rincian skor per kriteria; jumlah `nilai` sama dengan `score`. */
  rincian: KontribusiSkor[];
};

const MILIAR = 1_000_000_000;

export function budgetBounds(preset: BudgetPreset): [number, number] {
  if (preset === "kecil") return [0, MILIAR];
  if (preset === "menengah") return [MILIAR, 25 * MILIAR];
  return [25 * MILIAR, Number.POSITIVE_INFINITY];
}

/** Skor kecocokan modal bertingkat: dalam rentang = 1, dekat batas = parsial. */
export function budgetFitScore(valueRupiah: number, preset: BudgetPreset): number {
  const [min, max] = budgetBounds(preset);
  if (valueRupiah >= min && valueRupiah <= max) return 1;
  if (valueRupiah < min) {
    const ratio = valueRupiah / min;
    return ratio >= 0.5 ? 0.5 : ratio >= 0.25 ? 0.25 : 0;
  }
  const ratio = max / valueRupiah;
  return ratio >= 0.5 ? 0.5 : ratio >= 0.25 ? 0.25 : 0;
}

const WEIGHTS = {
  sector: 0.35,
  location: 0.2,
  budget: 0.25,
  priority: 0.2,
} as const;

function minMax(values: number[]): { min: number; max: number } {
  const min = Math.min(...values);
  const max = Math.max(...values);
  return { min, max: max === min ? min + 1 : max };
}

function norm(val: number, range: { min: number; max: number }): number {
  return Math.max(0, Math.min(1, (val - range.min) / (range.max - range.min)));
}

/**
 * Hitung skor rekomendasi berbobot sesuai PRD 5.2.
 * Bobot direnormalisasi ke kriteria yang dipilih pengguna agar skor selalu 0..1.
 */
export function scoreOpportunities<T extends ScorableOpportunity>(
  items: T[],
  prefs: RecommendPreferences,
  locale: Locale,
  limit = 6,
): ScoredResult<T>[] {
  if (items.length === 0) return [];

  const sectors = new Set((prefs.sectors ?? []).filter(Boolean));
  const districts = new Set((prefs.districts ?? []).filter(Boolean));
  const hasSector = sectors.size > 0;
  const hasDistrict = districts.size > 0;
  const hasBudget = Boolean(prefs.budget);
  const hasPriority = Boolean(prefs.priority);

  const roiRange = minMax(items.map((i) => i.estRoiPercent));
  const paybackRange = minMax(items.map((i) => i.paybackYears));
  const jobsRange = minMax(items.map((i) => i.jobsEstimate ?? 0));

  const en = locale === "en";
  const angka = (n: number) => formatNumber(n, locale);
  const activeWeightSum =
    (hasSector ? WEIGHTS.sector : 0) +
    (hasDistrict ? WEIGHTS.location : 0) +
    (hasBudget ? WEIGHTS.budget : 0) +
    (hasPriority ? WEIGHTS.priority : 0);

  const scored = items.map((item) => {
    const reasons: string[] = [];
    const rincian: KontribusiSkor[] = [];
    let score = 0;

    if (activeWeightSum === 0) {
      // Tanpa preferensi: prioritaskan unggulan + keseimbangan ROI dan balik modal
      const roiScore = norm(item.estRoiPercent, roiRange);
      const pbScore = 1 - norm(item.paybackYears, paybackRange);
      score = (item.featured ? 0.5 : 0.2) + 0.25 * roiScore + 0.25 * pbScore;
      score = Math.min(1, score);
      rincian.push(
        { kriteria: "unggulan", nilai: item.featured ? 0.5 : 0.2, penuh: 0.5 },
        { kriteria: "roi", nilai: 0.25 * roiScore, penuh: 0.25 },
        { kriteria: "payback", nilai: 0.25 * pbScore, penuh: 0.25 },
      );
      if (item.featured) {
        reasons.push(en ? "Featured opportunity" : "Termasuk peluang unggulan");
      }
      reasons.push(
        en
          ? `Est. ROI ${angka(item.estRoiPercent)}% · payback ${angka(item.paybackYears)} years`
          : `Est. ROI ${angka(item.estRoiPercent)}% · balik modal ${angka(item.paybackYears)} tahun`,
      );
    } else {
      let weighted = 0;
      const catat = (kriteria: KriteriaSkor, bobot: number, penuh: number) =>
        rincian.push({
          kriteria,
          nilai: bobot / activeWeightSum,
          penuh: penuh / activeWeightSum,
        });

      if (hasSector) {
        const s = sectors.has(item.sectorSlug) ? 1 : 0;
        weighted += s * WEIGHTS.sector;
        catat("sektor", s * WEIGHTS.sector, WEIGHTS.sector);
        if (s === 1) {
          reasons.push(en ? `${item.sectorName} sector` : `sektor ${item.sectorName}`);
        }
      }

      if (hasDistrict) {
        const d = districts.has(item.districtSlug) ? 1 : 0;
        weighted += d * WEIGHTS.location;
        catat("lokasi", d * WEIGHTS.location, WEIGHTS.location);
        if (d === 1) {
          reasons.push(en ? `in ${item.districtName}` : `di Kec. ${item.districtName}`);
        }
      }

      if (hasBudget && prefs.budget) {
        const b = budgetFitScore(Number(item.investmentValue), prefs.budget);
        weighted += b * WEIGHTS.budget;
        catat("modal", b * WEIGHTS.budget, WEIGHTS.budget);
        if (b === 1) {
          reasons.push(en ? "within capital range" : "sesuai kisaran modal");
        } else if (b > 0) {
          reasons.push(en ? "close to capital range" : "mendekati kisaran modal");
        }
      }

      if (hasPriority && prefs.priority) {
        let p = 0;
        if (prefs.priority === "payback") {
          p = 1 - norm(item.paybackYears, paybackRange);
          if (p >= 0.6) {
            reasons.push(
              en
                ? `payback ${angka(item.paybackYears)} years`
                : `balik modal ${angka(item.paybackYears)} tahun`,
            );
          }
        } else if (prefs.priority === "roi") {
          p = norm(item.estRoiPercent, roiRange);
          if (p >= 0.6) {
            reasons.push(`est. ROI ${angka(item.estRoiPercent)}%`);
          }
        } else {
          p = norm(item.jobsEstimate ?? 0, jobsRange);
          if (p >= 0.5 && item.jobsEstimate) {
            reasons.push(
              en
                ? `${angka(item.jobsEstimate)} est. jobs`
                : `${angka(item.jobsEstimate)} est. tenaga kerja`,
            );
          }
        }
        weighted += p * WEIGHTS.priority;
        catat("prioritas", p * WEIGHTS.priority, WEIGHTS.priority);
      }

      score = weighted / activeWeightSum;
    }

    const prefix = activeWeightSum === 0 ? "" : en ? "Matches: " : "Cocok: ";
    const fallbackReason = en
      ? "Alternative based on available data"
      : "Alternatif dari data yang tersedia";
    const reason =
      reasons.length > 0 ? `${prefix}${reasons.join(", ")}` : fallbackReason;

    return {
      item,
      score,
      scorePercent: Math.round(score * 100),
      reason,
      rincian,
    };
  });

  scored.sort((a, b) => {
    if (Math.abs(b.score - a.score) > 1e-6) return b.score - a.score;
    if (a.item.featured !== b.item.featured) return a.item.featured ? -1 : 1;
    if (a.item.investmentValue !== b.item.investmentValue) {
      return a.item.investmentValue < b.item.investmentValue ? -1 : 1;
    }
    return a.item.id - b.item.id;
  });

  return scored.slice(0, limit);
}

/**
 * Peluang Serupa (FR-PUB-07 tanpa embedding — titik sambung bagi AI engineer):
 * 0.6 kemiripan fitur numerik ternormalisasi + 0.4 kesamaan sektor.
 */
export function rankSimilarOpportunities<T extends ScorableOpportunity>(
  target: T,
  candidates: T[],
  limit = 3,
): T[] {
  const pool = candidates.filter((c) => c.id !== target.id);
  if (pool.length === 0) return [];

  const all = [target, ...pool];
  const valRange = minMax(all.map((i) => Math.log10(Math.max(1, Number(i.investmentValue)))));
  const roiRange = minMax(all.map((i) => i.estRoiPercent));
  const pbRange = minMax(all.map((i) => i.paybackYears));
  const jobsRange = minMax(all.map((i) => i.jobsEstimate ?? 0));
  const landRange = minMax(all.map((i) => i.landAreaHa ?? 0));

  const vectorOf = (o: T) => [
    norm(Math.log10(Math.max(1, Number(o.investmentValue))), valRange),
    norm(o.estRoiPercent, roiRange),
    norm(o.paybackYears, pbRange),
    norm(o.jobsEstimate ?? 0, jobsRange),
    norm(o.landAreaHa ?? 0, landRange),
  ];

  const tv = vectorOf(target);
  const maxDist = Math.sqrt(tv.length);

  return pool
    .map((candidate) => {
      const cv = vectorOf(candidate);
      const dist = Math.sqrt(
        tv.reduce((acc, v, idx) => acc + (v - cv[idx]) ** 2, 0),
      );
      const numericSim = 1 - dist / maxDist;
      const sectorSim = candidate.sectorSlug === target.sectorSlug ? 1 : 0;
      const score = 0.6 * numericSim + 0.4 * sectorSim;
      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score || a.candidate.id - b.candidate.id)
    .slice(0, limit)
    .map((x) => x.candidate);
}
