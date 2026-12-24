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

/** Tidak pernah melempar: kegagalan log tidak boleh menggagalkan halaman. */
export async function logSearch(input: LogSearchInput): Promise<void> {
  try {
    await prisma.searchLog.create({
      data: {
        queryText: redactQuery(input.queryText),
        parsedFilters: input.parsedFilters ?? undefined,
        resultCount: Math.max(0, Math.round(input.resultCount)),
        method: input.method,
        locale: input.locale.slice(0, 5),
        durationMs:
          typeof input.durationMs === "number" && Number.isFinite(input.durationMs)
            ? Math.round(input.durationMs)
            : null,
      },
    });
  } catch (err) {
    console.error("[search-log] gagal mencatat pencarian:", err instanceof Error ? err.message : err);
  }
}
