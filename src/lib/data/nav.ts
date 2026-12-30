import "server-only";
// Isi pratinjau panel navbar. Navbar tampil di semua halaman, jadi hasilnya di-cache
// di memori 5 menit per bahasa, dan dibuang saat dashboard mengubah isinya.
import type { Locale } from "@/i18n/routing";
import { estimateReadingMinutes } from "@/lib/markdown";
import { prisma } from "@/lib/prisma";
import { ambilSimpanan } from "@/lib/simpanan";

const TTL_MS = 5 * 60 * 1000;
/** Navbar tidak boleh menahan halaman saat database lambat atau mati. */
const TUNGGU_MS = 2500;

export type NavPreview = {
  jumlahKecamatan: number;
  sektor: { nama: string; jumlah: number }[];
  lokasi: { nama: string; jumlah: number }[];
  prosedur: { judul: string }[];
  edukasi: { judul: string; menit: number }[];
  faq: { tanya: string }[];
};

/** Isi panel yang siap tampil; teksnya sudah dirangkai di server. */
export type NavPanel = {
  wilayah: string;
  baris: Record<string, { kiri: string; kanan?: string }[]>;
};

const jumlahTerbit = {
  select: { opportunities: { where: { status: "PUBLISHED" as const } } },
};

async function load(locale: Locale): Promise<NavPreview> {
  const [sectors, districts, steps, articles, faqs] = await Promise.all([
    prisma.sector.findMany({
      orderBy: { sortOrder: "asc" },
      take: 7, // sebanyak yang muat di panel
      select: { nameId: true, nameEn: true, _count: jumlahTerbit },
    }),
    prisma.district.findMany({ select: { name: true, _count: jumlahTerbit } }),
    prisma.procedureStep.findMany({
      orderBy: { stepOrder: "asc" },
      take: 5,
      select: { titleId: true, titleEn: true },
    }),
    prisma.article.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      take: 5,
      // Isi artikel hanya dalam bahasa yang tampil, untuk menghitung menit baca.
      select: {
        titleId: true,
        titleEn: true,
        contentId: locale === "id",
        contentEn: locale === "en",
      },
    }),
    prisma.faq.findMany({
      orderBy: { sortOrder: "asc" },
      take: 4,
      select: { questionId: true, questionEn: true },
    }),
  ]);
  const en = locale === "en";
  return {
    jumlahKecamatan: districts.length,
    sektor: sectors.map((s) => ({
      nama: en ? s.nameEn : s.nameId,
      jumlah: s._count.opportunities,
    })),
    lokasi: districts
      .map((d) => ({ nama: d.name, jumlah: d._count.opportunities }))
      .filter((d) => d.jumlah > 0)
      .sort((a, b) => b.jumlah - a.jumlah || a.nama.localeCompare(b.nama, "id"))
      .slice(0, 5),
    prosedur: steps.map((s) => ({ judul: en ? s.titleEn : s.titleId })),
    edukasi: articles.map((a) => ({
      judul: en ? a.titleEn : a.titleId,
      menit: estimateReadingMinutes((en ? a.contentEn : a.contentId) ?? ""),
    })),
    faq: faqs.map((f) => ({ tanya: en ? f.questionEn : f.questionId })),
  };
}

/** Null bila query gagal atau terlalu lama; kegagalan tidak di-cache. */
export async function getNavPreview(locale: Locale): Promise<NavPreview | null> {
  const proses = ambilSimpanan(`nav:${locale}`, TTL_MS, () => load(locale));
  let timer: ReturnType<typeof setTimeout> | undefined;
  const batas = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), TUNGGU_MS);
  });
  try {
    return await Promise.race([proses, batas]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
