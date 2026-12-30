// Data publik yang sama untuk semua pengunjung, dibaca sekali lalu dipakai bersama antar
// permintaan. Dibuang oleh buangSimpanan() saat dashboard mengubah data; batas satu menit
// hanya untuk perubahan dari luar aplikasi (Prisma Studio, skrip).
import type { Prisma } from "@/generated/prisma/client";
import { currentEmbedding } from "@/lib/ai/opportunity-embeddings";
import { prisma } from "@/lib/prisma";
import { ambilSimpanan } from "@/lib/simpanan";

const TTL_MS = 60_000;

export const cardInclude = {
  sector: true,
  district: true,
  cluster: true,
  images: { orderBy: { sortOrder: "asc" }, take: 1 },
} satisfies Prisma.OpportunityInclude;

/** Vektor 384 angka per peluang tidak ikut dibaca bersama data kartu. */
export const cardOmit = { embedding: true } satisfies Prisma.OpportunityOmit;

export type OpportunityWithCard = Prisma.OpportunityGetPayload<{
  include: typeof cardInclude;
  omit: typeof cardOmit;
}>;

export const PUBLISHED = { status: "PUBLISHED" } as const;

/** Semua peluang terbit, urut id. */
export const getTerbit = () =>
  ambilSimpanan("terbit", TTL_MS, () =>
    prisma.opportunity.findMany({
      where: PUBLISHED,
      include: cardInclude,
      omit: cardOmit,
      orderBy: { id: "asc" },
    }),
  );

/** Vektor makna per id peluang terbit; yang belum dihitung atau sudah usang tidak ada. */
export const getVektorTerbit = () =>
  ambilSimpanan("vektor", TTL_MS, async () => {
    const rows = await prisma.opportunity.findMany({
      where: PUBLISHED,
      select: {
        id: true,
        titleId: true,
        titleEn: true,
        summaryId: true,
        summaryEn: true,
        descriptionId: true,
        descriptionEn: true,
        embedding: true,
        embeddingModel: true,
        embeddingHash: true,
      },
    });
    return new Map(
      rows.flatMap((o) => {
        const vektor = currentEmbedding(o);
        return vektor ? [[o.id, vektor] as const] : [];
      }),
    );
  });

/** Sektor dengan dinasnya, menurut urutan tampil. */
export const getSektor = () =>
  ambilSimpanan("sektor", TTL_MS, () =>
    prisma.sector.findMany({ orderBy: { sortOrder: "asc" }, include: { agency: true } }),
  );

export const getKecamatan = () =>
  ambilSimpanan("kecamatan", TTL_MS, () => prisma.district.findMany({ orderBy: { name: "asc" } }));

/** Kelompok K-Means yang sedang aktif; kosong bila belum pernah dijalankan. */
export const getKelompokAktif = () =>
  ambilSimpanan("kelompok", TTL_MS, async () => {
    const run = await prisma.clusterRun.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      include: { clusters: { orderBy: { index: "asc" } } },
    });
    return run?.clusters ?? [];
  });
