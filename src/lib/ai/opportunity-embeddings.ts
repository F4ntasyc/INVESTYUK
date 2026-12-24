import { createHash } from "node:crypto";
import type { PrismaClient } from "../../generated/prisma/client";
import { EMBEDDING_DIMENSIONS, EMBEDDING_MODEL, embedText } from "./embedding";
import { isVector } from "./semantic-search";

type OpportunityText = {
  titleId: string;
  titleEn: string;
  summaryId: string;
  summaryEn: string;
  descriptionId: string;
  descriptionEn: string;
};

export function opportunityText(row: OpportunityText): string {
  return [row.titleId, row.titleEn, row.summaryId, row.summaryEn, row.descriptionId, row.descriptionEn]
    .map((part) => part.trim())
    .join("\n");
}

export function opportunityEmbeddingHash(row: OpportunityText): string {
  return createHash("sha256").update(`${EMBEDDING_MODEL}\n${opportunityText(row)}`).digest("hex");
}

export function currentEmbedding(row: OpportunityText & {
  embedding: unknown;
  embeddingModel: string | null;
  embeddingHash: string | null;
}): number[] | null {
  if (row.embeddingModel !== EMBEDDING_MODEL || row.embeddingHash !== opportunityEmbeddingHash(row)) return null;
  return isVector(row.embedding) && row.embedding.length === EMBEDDING_DIMENSIONS ? row.embedding : null;
}

export async function syncOpportunityEmbedding(db: PrismaClient, id: number): Promise<boolean> {
  const row = await db.opportunity.findUnique({ where: { id } });
  if (!row || currentEmbedding(row)) return false;
  const embedding = await embedText(opportunityText(row), "passage");
  // Jangan menulis vektor lama bila teks berubah selama model menghitung.
  const updated = await db.opportunity.updateMany({
    where: {
      id,
      titleId: row.titleId, titleEn: row.titleEn,
      summaryId: row.summaryId, summaryEn: row.summaryEn,
      descriptionId: row.descriptionId, descriptionEn: row.descriptionEn,
    },
    data: { embedding, embeddingModel: EMBEDDING_MODEL, embeddingHash: opportunityEmbeddingHash(row) },
  });
  return updated.count > 0;
}

export async function rebuildOpportunityEmbeddings(db: PrismaClient): Promise<number> {
  const rows = await db.opportunity.findMany({ select: { id: true }, orderBy: { id: "asc" } });
  let updated = 0;
  for (const row of rows) {
    if (await syncOpportunityEmbedding(db, row.id)) updated++;
  }
  return updated;
}
