import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const BASE_URL = (process.env.AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");

const STATIC_PATHS = [
  "",
  "/peluang",
  "/sektor",
  "/potensi",
  "/prosedur",
  "/faq",
  "/edukasi",
  "/rekomendasi",
  "/bandingkan",
  "/inquiry",
  "/lacak",
  "/tentang",
  "/kebijakan-privasi",
  "/syarat",
];

function pairEntries(path: string, lastModified?: Date): MetadataRoute.Sitemap {
  return [
    { url: `${BASE_URL}${path || "/"}`, lastModified },
    { url: `${BASE_URL}/en${path || ""}`, lastModified },
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = STATIC_PATHS.flatMap((p) => pairEntries(p));
  if (!process.env.DATABASE_URL) return entries;

  try {
    const [opportunities, sectors, articles] = await Promise.all([
      prisma.opportunity.findMany({
        where: { status: "PUBLISHED" },
        select: { slug: true, updatedAt: true },
      }),
      prisma.sector.findMany({ select: { slug: true } }),
      prisma.article.findMany({
        where: { status: "PUBLISHED" },
        select: { slug: true, updatedAt: true },
      }),
    ]);

    for (const o of opportunities) {
      entries.push(...pairEntries(`/peluang/${o.slug}`, o.updatedAt));
    }
    for (const s of sectors) {
      entries.push(...pairEntries(`/sektor/${s.slug}`));
    }
    for (const a of articles) {
      entries.push(...pairEntries(`/edukasi/${a.slug}`, a.updatedAt));
    }
  } catch {
    /* fallback aman ke rute statis bila DB belum tersedia */
  }

  return entries;
}
