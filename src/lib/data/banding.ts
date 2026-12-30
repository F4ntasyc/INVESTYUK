import "server-only";
import type { Calon } from "@/components/site/kotak-cari";
import type { Locale } from "@/i18n/routing";
import { baris, getDasar, nilaiTerbesarDulu } from "@/lib/data/jelajah";
import { toCard } from "@/lib/data/opportunities";
import type { OpportunityWithCard } from "@/lib/data/publik";
import { cocok } from "@/lib/peluang/saring";
import { prisma } from "@/lib/prisma";

export const MAKS_BANDING = 3;

/** "1,2,3" menjadi id angka, tanpa kembar, paling banyak tiga. */
export const bacaIds = (teks: unknown): number[] =>
  typeof teks !== "string"
    ? []
    : [
        ...new Set(
          teks
            .split(",")
            .map((s) => Number(s.trim()))
            .filter((n) => Number.isInteger(n) && n > 0),
        ),
      ].slice(0, MAKS_BANDING);

/** Peluang terbit menurut urutan `ids`, dengan jumlah dokumen dan dinas pembinanya. */
export async function getBanding(locale: Locale, ids: number[]) {
  if (ids.length === 0) return [];
  const [{ terbit, sektor }, syarat] = await Promise.all([
    getDasar(),
    prisma.opportunityRequirement.groupBy({
      by: ["opportunityId"],
      where: { opportunityId: { in: ids } },
      _count: { _all: true },
    }),
  ]);
  const jumlah = new Map(syarat.map((s) => [s.opportunityId, s._count._all]));
  const dinas = new Map(sektor.map((s) => [s.id, s.agency]));
  return ids.flatMap((id) => {
    const o = terbit.find((x) => x.id === id);
    if (!o) return [];
    const d = dinas.get(o.sectorId);
    return [
      {
        ...toCard(o, locale),
        nilai: Number(o.investmentValue),
        luas: o.landAreaHa === null ? null : Number(o.landAreaHa),
        pekerja: o.jobsEstimate,
        alamat: o.address,
        dokumen: jumlah.get(id) ?? 0,
        dinas: d ? (locale === "en" ? d.nameEn : d.nameId) : null,
      },
    ];
  });
}

/** Tiga perbandingan siap pakai; yang isinya kurang dari dua peluang tidak ditampilkan. */
export async function getContohBanding(locale: Locale) {
  const { terbit } = await getDasar();
  const perikananKecil = {
    sektor: ["perikanan"],
    kecamatan: [],
    modal: "kecil" as const,
    kata: [],
  };
  const tiga = (daftar: OpportunityWithCard[]) =>
    daftar.slice(0, MAKS_BANDING).map((o) => toCard(o, locale));
  return [
    { kunci: "contohNilai" as const, isi: tiga([...terbit].sort(nilaiTerbesarDulu)) },
    {
      kunci: "contohRoi" as const,
      isi: tiga(
        [...terbit].sort((a, b) => Number(b.estRoiPercent) - Number(a.estRoiPercent) || a.id - b.id),
      ),
    },
    {
      kunci: "contohPerikanan" as const,
      isi: tiga(terbit.filter((o) => cocok(baris(o), perikananKecil)).sort(nilaiTerbesarDulu)),
    },
  ].filter((c) => c.isi.length > 1);
}

/** Satu baris di kotak pencarian peluang. */
export function calonDari(o: OpportunityWithCard, locale: Locale): Calon {
  const k = toCard(o, locale);
  return {
    id: k.id,
    slug: k.slug,
    judul: k.title,
    sektor: k.sectorName,
    kecamatan: k.districtName,
    nilai: k.valueShort,
    foto: k.imageSrc,
  };
}

/** Isi awal kotak pencarian: nilai terbesar dulu. */
export async function getPilihanAwal(locale: Locale, kecuali: number[], jumlah: number) {
  const { terbit } = await getDasar();
  return terbit
    .filter((o) => !kecuali.includes(o.id))
    .sort(nilaiTerbesarDulu)
    .slice(0, jumlah)
    .map((o) => calonDari(o, locale));
}
