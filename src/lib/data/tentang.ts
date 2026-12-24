import "server-only";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { chipCari } from "@/lib/data/chip-cari";
import { getDasar } from "@/lib/data/jelajah";
import { prisma } from "@/lib/prisma";
import { applyIgnore } from "@/lib/search/apply-ignore";
import { getSearchDictionary } from "@/lib/search/dictionary";
import { parseSearchQuery } from "@/lib/search/parse-query";

/** Filter yang dibaca pengurai pencarian dari kalimat contoh. */
export async function bacaContoh(locale: Locale, kalimat: string) {
  const [{ sektor, kecamatan }, kamus, t] = await Promise.all([
    getDasar(),
    getSearchDictionary(),
    getTranslations({ locale, namespace: "beranda.hasil" }),
  ]);
  const nama = new Map<string, string>([
    ...sektor.map((s) => [`sector:${s.slug}`, locale === "en" ? s.nameEn : s.nameId] as const),
    ...kecamatan.map((k) => [`district:${k.slug}`, k.name] as const),
  ]);
  return chipCari(applyIgnore(parseSearchQuery(kalimat, kamus), []).detected, nama, t, locale);
}

/** Jumlah peluang terbit per kelompok K-Means; null bila belum ada hasil yang aktif. */
export async function getKelompok(locale: Locale) {
  const run = await prisma.clusterRun.findFirst({
    where: { isActive: true },
    include: { clusters: { orderBy: { index: "asc" } } },
  });
  if (!run?.clusters.length) return null;
  const { terbit } = await getDasar();
  return run.clusters.map((c) => ({
    id: c.id,
    nama: locale === "en" ? c.labelEn : c.labelId,
    jumlah: terbit.filter((o) => o.clusterId === c.id).length,
  }));
}
