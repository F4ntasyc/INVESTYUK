import "server-only";
import { getTranslations } from "next-intl/server";
import { cache } from "react";
import type { Locale } from "@/i18n/routing";
import { kataPeluang, uraiKueri } from "@/lib/data/opportunities";
import { getKecamatan, getSektor, getTerbit, type OpportunityWithCard } from "@/lib/data/publik";
import { formatNumber, formatRupiahPendek } from "@/lib/format";
import { type BarisSaring, type Ringkasan, type Terurai } from "@/lib/peluang/saring";
import { letakPin, type Titik } from "@/lib/peta/pin";
import { applyIgnore } from "@/lib/search/apply-ignore";
import { getSearchDictionary } from "@/lib/search/dictionary";
import { keywordTokens } from "@/lib/search/relevance";

/** Semua peluang terbit, sektor (dengan dinasnya), dan kecamatan. */
export async function getDasar() {
  const [terbit, sektor, kecamatan] = await Promise.all([getTerbit(), getSektor(), getKecamatan()]);
  return { terbit, sektor, kecamatan };
}

export const baris = (o: OpportunityWithCard): BarisSaring => ({
  sektor: o.sector.slug,
  kecamatan: o.district.slug,
  kelompok: o.clusterId,
  nilai: o.investmentValue,
  roi: Number(o.estRoiPercent),
  balikModal: Number(o.paybackYears),
  pekerja: o.jobsEstimate,
  kata: kataPeluang(o),
});

export const totalNilai = (daftar: readonly OpportunityWithCard[]) =>
  daftar.reduce((t, o) => t + o.investmentValue, BigInt(0));

/** Terbesar dulu; nilai yang sama diurutkan menurut id, seperti urutan "nilai tertinggi". */
export const nilaiTerbesarDulu = (a: OpportunityWithCard, b: OpportunityWithCard) =>
  a.investmentValue === b.investmentValue
    ? a.id - b.id
    : a.investmentValue > b.investmentValue
      ? -1
      : 1;

/** Sektor berikut peluangnya, total nilai terbesar dulu. */
export const getSektorUrut = cache(async () => {
  const { terbit, sektor } = await getDasar();
  return sektor
    .map((s) => {
      const peluang = terbit.filter((o) => o.sectorId === s.id).sort(nilaiTerbesarDulu);
      return { ...s, peluang, total: totalNilai(peluang) };
    })
    .sort((a, b) => (a.total === b.total ? a.sortOrder - b.sortOrder : a.total > b.total ? -1 : 1));
});

/** Deskripsi pendek sektor dari messages; sektor yang belum punya memakai deskripsi database. */
export async function getKetSektor(locale: Locale) {
  const t = await getTranslations({ locale, namespace: "jelajah.sektorPendek" });
  return (s: { slug: string; descriptionId: string; descriptionEn: string }) => {
    const kunci = s.slug as "energi";
    return t.has(kunci) ? t(kunci) : locale === "en" ? s.descriptionEn : s.descriptionId;
  };
}

/** Kecamatan dan jumlah peluangnya, terbanyak dulu. */
export function perKecamatan(daftar: readonly OpportunityWithCard[]) {
  const per = new Map<string, { slug: string; nama: string; jumlah: number }>();
  for (const { district } of daftar) {
    const k = per.get(district.slug) ?? { slug: district.slug, nama: district.name, jumlah: 0 };
    k.jumlah += 1;
    per.set(district.slug, k);
  }
  return [...per.values()].sort((a, b) => b.jumlah - a.jumlah || a.nama.localeCompare(b.nama));
}

/** Letak pin semua peluang terbit (stabil, tidak bergantung pada filter). */
export async function getLetakPin(): Promise<Map<string, Titik>> {
  const terbit = await getTerbit();
  return letakPin(terbit.map((o) => ({ slug: o.slug, kecamatan: o.district.slug })));
}

/** Angka ringkasan yang siap tampil. `tahun` menambahkan satuannya. */
export function tulisRingkasan(r: Ringkasan, locale: Locale, tahun: (rentang: string) => string) {
  const rentang = ([a, b]: [number, number]) =>
    a === b ? formatNumber(a, locale) : `${formatNumber(a, locale)}–${formatNumber(b, locale)}`;
  return {
    modal: formatRupiahPendek(r.modalMulai, locale),
    roi: `${rentang(r.roi)}%`,
    balikModal: tahun(rentang(r.balikModal)),
    pekerja: r.pekerja === null ? null : formatNumber(r.pekerja, locale),
  };
}

/** Pembaca kalimat pencarian yang sama dengan queryOpportunities, untuk berbagai "abaikan". */
export async function getPengurai(q: string, persis: boolean) {
  if (!q) return () => null;
  const terurai = uraiKueri(q, await getSearchDictionary(), persis);
  return (abaikan: string[]): Terurai => {
    const { sectors, districts, minJuta, maxJuta, residual } = applyIgnore(terurai, abaikan);
    return { sectors, districts, minJuta, maxJuta, kata: keywordTokens(residual) };
  };
}
