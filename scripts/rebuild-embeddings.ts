import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../src/generated/prisma/client";
import { rebuildOpportunityEmbeddings } from "../src/lib/ai/opportunity-embeddings";
import { mariadbConfigFromUrl } from "../src/lib/db-config";

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL belum diisi.");
  const db = new PrismaClient({ adapter: new PrismaMariaDb(mariadbConfigFromUrl(process.env.DATABASE_URL)) });
  try {
    const count = await rebuildOpportunityEmbeddings(db);
    console.log(`[embedding] ${count} peluang diperbarui.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("[embedding] Gagal:", error);
  process.exitCode = 1;
});
