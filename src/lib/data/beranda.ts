import "server-only";
import { cache } from "react";
import type { Locale } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth/session";
import { nilaiPer, pilihPerKecamatan, pilihUnggulan, sebaran } from "@/lib/beranda/pilih";
import {
  cardInclude,
  cardOmit,
  PUBLISHED,
  toCard,
} from "@/lib/data/opportunities";
import { formatRupiahPendek } from "@/lib/format";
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
export const getTerbit = cache(() =>
  prisma.opportunity.findMany({
    where: PUBLISHED,
    include: cardInclude,
    omit: cardOmit,
    orderBy: { id: "asc" },
  }),
);

/** Kartu penunjuk hero: satu peluang per kecamatan yang ada di peta. */
export async function getTurHero(locale: Locale) {
  const terbit = await getTerbit();
  return {
    tur: pilihPerKecamatan(terbit)
      .filter((o) => cariKecamatan(o.district.slug))
      .map((o) => {
        const k = toCard(o, locale);
        return {
          slug: k.slug,
          judul: k.title,
          kecamatan: k.districtName,
          kecamatanSlug: k.districtSlug,
          sektor: k.sectorName,
          sektorSlug: k.sectorSlug,
          nilai: k.valueShort,
        };
      }),
    ikonSektor: Object.fromEntries(terbit.map((o) => [o.sector.slug, o.sector.icon ?? ""])),
  };
}

export async function getPeluangPilihan(locale: Locale, jumlah: number) {
  return pilihUnggulan(await getTerbit(), jumlah).map((o) => toCard(o, locale));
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
      .map((o) => ({
        id: o.id,
        judul: locale === "en" ? o.titleEn : o.titleId,
        nilai: formatRupiahPendek(o.investmentValue, locale),
      })),
  };
}

/** Null bila belum ada peluang terbit. */
export async function getTotalNilai(): Promise<bigint | null> {
  const terbit = await getTerbit();
  return terbit.length > 0
    ? terbit.reduce((jumlah, o) => jumlah + o.investmentValue, BigInt(0))
    : null;
}

/** Sebaran empat angka untuk investor; null bila belum ada peluang terbit. */
export async function getAngkaInvestor() {
  const terbit = await getTerbit();
  if (terbit.length === 0) return null;
  const pekerja = terbit.flatMap((o) => (o.jobsEstimate ? [o.jobsEstimate] : []));
  return {
    modal: sebaran(terbit.map((o) => Number(o.investmentValue)), true),
    roi: sebaran(terbit.map((o) => Number(o.estRoiPercent))),
    balikModal: sebaran(terbit.map((o) => Number(o.paybackYears))),
    pekerja: pekerja.length
      ? { ...sebaran(pekerja, true), jumlah: pekerja.reduce((a, b) => a + b, 0) }
      : null,
  };
}

export async function getNilaiPerSektor(locale: Locale) {
  const [jumlah, terbit] = await Promise.all([prisma.sector.count(), getTerbit()]);
  return {
    jumlah,
    teratas: nilaiPer(terbit, (o) => ({ kunci: o.sector.id, isi: o.sector })).map((s) => ({
      id: s.kunci,
      nama: locale === "en" ? s.isi.nameEn : s.isi.nameId,
      ikon: s.isi.icon,
      nilai: formatRupiahPendek(s.nilai, locale),
    })),
  };
}

export async function getNilaiPerKecamatan(locale: Locale, jumlahBaris: number) {
  const [jumlah, terbit] = await Promise.all([prisma.district.count(), getTerbit()]);
  return {
    jumlah,
    teratas: nilaiPer(terbit, (o) => ({ kunci: o.district.id, isi: o.district.name }))
      .slice(0, jumlahBaris)
      .map((k) => ({ id: k.kunci, nama: k.isi, nilai: formatRupiahPendek(k.nilai, locale) })),
  };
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
