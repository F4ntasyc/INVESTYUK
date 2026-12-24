import "server-only";
import type { Locale } from "@/i18n/routing";
import { prisma } from "@/lib/prisma";

/** DPMPTSP, dinas yang tidak membina satu sektor: menjawab pertanyaan umum. */
const ID_DINAS_UMUM = 1;

export async function getDinasUmum(locale: Locale): Promise<string | null> {
  const d = await prisma.agency.findUnique({ where: { id: ID_DINAS_UMUM } });
  return d && (locale === "en" ? d.nameEn : d.nameId);
}
