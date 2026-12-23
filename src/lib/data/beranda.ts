import "server-only";
import { cache } from "react";
import type { Locale } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth/session";
import { pilihPerKecamatan, pilihUnggulan } from "@/lib/beranda/pilih";
import {
  cardInclude,
  PUBLISHED,
  toCard,
  type OpportunityCardData,
  type OpportunityWithCard,
} from "@/lib/data/opportunities";
import { cariKecamatan } from "@/lib/peta/kecamatan";
import { prisma } from "@/lib/prisma";

/** Beranda tidak menunggu database lebih lama dari ini. */
const TUNGGU_MS = 6000;

/** Null bila query gagal atau terlalu lama, supaya satu bagian tidak merusak seluruh Beranda. */
export async function aman<T>(nama: string, kerja: Promise<T>): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const batas = new Promise<never>((_, tolak) => {
    timer = setTimeout(() => tolak(new Error(`lebih dari ${TUNGGU_MS} ms`)), TUNGGU_MS);
  });
  try {
    return await Promise.race([kerja, batas]);
  } catch (error) {
    console.error(`[beranda] ${nama}:`, error);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Semua peluang terbit, dibaca sekali per permintaan dan dipakai beberapa bagian. */
const getTerbit = cache(() =>
  prisma.opportunity.findMany({
    where: PUBLISHED,
    include: cardInclude,
    orderBy: { id: "asc" },
  }),
);

export type KartuBeranda = OpportunityCardData & { sectorIcon: string | null };

const kartu = (o: OpportunityWithCard, locale: Locale): KartuBeranda => ({
  ...toCard(o, locale),
  sectorIcon: o.sector.icon,
});

/** Kartu penunjuk hero: satu peluang per kecamatan yang ada di peta. */
export async function getTurHero(locale: Locale) {
  const terbit = await getTerbit();
  return {
    tur: pilihPerKecamatan(terbit)
      .filter((o) => cariKecamatan(o.district.slug))
      .map((o) => {
        const k = kartu(o, locale);
        return {
          slug: k.slug,
          judul: k.title,
          kecamatan: k.districtName,
          kecamatanSlug: k.districtSlug,
          sektor: k.sectorName,
          sektorSlug: k.sectorSlug,
          nilai: k.value,
        };
      }),
    ikonSektor: Object.fromEntries(terbit.map((o) => [o.sector.slug, o.sector.icon ?? ""])),
  };
}

export async function getPeluangPilihan(locale: Locale, jumlah: number) {
  return pilihUnggulan(await getTerbit(), jumlah).map((o) => kartu(o, locale));
}

/** Pengguna yang login dan peluang mana saja (dari `ids`) yang sudah disimpannya. */
export async function getStatusSimpan(ids: number[]) {
  const user = await getCurrentUser();
  if (!user) return { masuk: false, tersimpan: new Set<number>() };
  const rows = await prisma.savedOpportunity.findMany({
    where: { userId: user.id, opportunityId: { in: ids } },
    select: { opportunityId: true },
  });
  return { masuk: true, tersimpan: new Set(rows.map((r) => r.opportunityId)) };
}

export async function getNilaiTerbesar(locale: Locale, jumlah: number) {
  const terbit = await getTerbit();
  return {
    total: terbit.length,
    teratas: [...terbit]
      .sort((a, b) =>
        a.investmentValue === b.investmentValue
          ? a.id - b.id
          : a.investmentValue > b.investmentValue
            ? -1
            : 1,
      )
      .slice(0, jumlah)
      .map((o) => kartu(o, locale)),
  };
}

export async function getPeluangPerKecamatan() {
  const rows = await prisma.district.findMany({
    orderBy: { name: "asc" },
    select: {
      slug: true,
      name: true,
      _count: { select: { opportunities: { where: PUBLISHED } } },
    },
  });
  return rows.map((d) => ({ slug: d.slug, nama: d.name, jumlah: d._count.opportunities }));
}

export async function getLangkahProsedur(locale: Locale) {
  const rows = await prisma.procedureStep.findMany({
    orderBy: { stepOrder: "asc" },
    select: { id: true, titleId: true, titleEn: true },
  });
  return rows.map((s) => ({ id: s.id, judul: locale === "en" ? s.titleEn : s.titleId }));
}

export const STATUS_INQUIRY = ["NEW", "IN_PROGRESS", "REPLIED", "DONE"] as const;

/** Hanya jumlah per status; tidak ada data pribadi yang dibaca. */
export async function getInquiryPerStatus() {
  const rows = await prisma.inquiry.groupBy({ by: ["status"], _count: { _all: true } });
  const jumlah = new Map(rows.map((r) => [r.status, r._count._all]));
  return STATUS_INQUIRY.map((status) => ({ status, jumlah: jumlah.get(status) ?? 0 }));
}
