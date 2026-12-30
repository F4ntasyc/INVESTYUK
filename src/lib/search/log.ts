import "server-only";
// Pencatatan pencarian ke SearchLog (tanpa IP; kueri disamarkan).
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { SearchMethod } from "@/lib/data/opportunities";
import { redactQuery } from "./redact";

export type LogSearchInput = {
  queryText: string;
  parsedFilters?: Prisma.InputJsonValue | null;
  resultCount: number;
  method: SearchMethod;
  locale: string;
  durationMs?: number | null;
};

// Log ditulis berkelompok, satu tulisan dalam satu waktu: saat ramai, satu tulisan per
// pencarian menghabiskan semua koneksi database.
const MAKS_SEKALI_TULIS = 200;
const antrean: Prisma.SearchLogCreateManyInput[] = [];
let menulis: Promise<void> | null = null;

async function tulisAntrean() {
  try {
    while (antrean.length > 0) {
      await prisma.searchLog.createMany({ data: antrean.splice(0, MAKS_SEKALI_TULIS) });
    }
  } finally {
    menulis = null;
  }
}

/** Tidak pernah melempar: kegagalan log tidak boleh menggagalkan halaman. */
export async function logSearch(input: LogSearchInput): Promise<void> {
  try {
    antrean.push({
      queryText: redactQuery(input.queryText),
      parsedFilters: input.parsedFilters ?? undefined,
      resultCount: Math.max(0, Math.round(input.resultCount)),
      method: input.method,
      locale: input.locale.slice(0, 5),
      durationMs:
        typeof input.durationMs === "number" && Number.isFinite(input.durationMs)
          ? Math.round(input.durationMs)
          : null,
      createdAt: new Date(),
    });
    await (menulis ??= tulisAntrean());
  } catch (err) {
    console.error("[search-log] gagal mencatat pencarian:", err instanceof Error ? err.message : err);
  }
}
