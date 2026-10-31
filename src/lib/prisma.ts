import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@/generated/prisma/client";
import { mariadbConfigFromUrl } from "./db-config";

// Adapter diberi objek config (bukan string) agar bisa menyalakan
// allowPublicKeyRetrieval; alasannya ada di ./db-config.ts.
function createPrismaClient() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }
  return new PrismaClient({
    adapter: new PrismaMariaDb(mariadbConfigFromUrl(url)),
  });
}

// Reuse one client across hot reloads in dev to avoid opening extra connection pools.
const globalForPrisma = globalThis as unknown as {
  prisma?: ReturnType<typeof createPrismaClient>;
};

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
