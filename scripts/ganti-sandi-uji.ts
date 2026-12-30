// Mengganti sandi semua akun uji (tabel "Akun uji" di README) sebelum web dibuka ke luar.
//   npx tsx scripts/ganti-sandi-uji.ts
// Sandi diketik di terminal: tidak ditampilkan, tidak dicatat, dan tidak disimpan di berkas.
// `npm run db:seed` mengembalikan sandinya ke SEED_TEST_PASSWORD, jadi jalankan skrip ini
// lagi setiap kali sesudah seed.
import "dotenv/config";
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { mariadbConfigFromUrl } from "../src/lib/db-config";

const AKUN = [
  "admin@investyuk.test",
  "dinas.pertanian@investyuk.test",
  "dinas.pariwisata@investyuk.test",
  "investor1@investyuk.test",
  "investor2@investyuk.test",
];
const MIN_KARAKTER = 12;
/** bcrypt hanya membaca 72 byte pertama. */
const MAKS_BYTE = 72;

/** Semua nilai di .env.example, karena berkas itu bisa dibaca siapa saja di repositori. */
function nilaiContoh(): string[] {
  return readFileSync(".env.example", "utf8")
    .split(/\r?\n/)
    .filter((b) => b && !b.startsWith("#") && b.includes("="))
    .map((b) => b.slice(b.indexOf("=") + 1).trim().replace(/^"|"$/g, ""));
}

function periksa(sandi: string, ulang: string): string | null {
  if (sandi.length < MIN_KARAKTER) return `Sandi minimal ${MIN_KARAKTER} karakter.`;
  if (Buffer.byteLength(sandi) > MAKS_BYTE) return `Sandi maksimal ${MAKS_BYTE} byte.`;
  if (nilaiContoh().includes(sandi)) return "Sandi itu tertulis di .env.example. Pakai yang lain.";
  if (sandi !== ulang) return "Kedua ketikan tidak sama.";
  return null;
}

async function tanyaSandi(): Promise<[string, string]> {
  // Keluaran readline dibuang supaya ketikan tidak tampil; pertanyaannya ditulis sendiri.
  const bisu = new Writable({ write: (_isi, _kode, selesai) => selesai() });
  const rl = createInterface({ input: process.stdin, output: bisu, terminal: true });
  rl.once("SIGINT", () => {
    console.log("\nDibatalkan. Tidak ada yang diubah.");
    process.exit(1);
  });
  const jawaban = rl[Symbol.asyncIterator]();
  const tanya = async (teks: string) => {
    process.stdout.write(teks);
    const { value } = await jawaban.next();
    process.stdout.write("\n");
    return String(value ?? "");
  };
  const hasil: [string, string] = [await tanya("Sandi baru: "), await tanya("Ulangi sandi baru: ")];
  rl.close();
  return hasil;
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL belum diisi.");
  const config = mariadbConfigFromUrl(process.env.DATABASE_URL);
  console.log(`Database: ${config.database} di ${config.host}:${config.port}`);
  console.log(`Sandi ${AKUN.length} akun uji akan diganti. Ketikan tidak ditampilkan.`);

  const [sandi, ulang] = await tanyaSandi();
  const salah = periksa(sandi, ulang);
  if (salah) throw new Error(salah);

  const db = new PrismaClient({ adapter: new PrismaMariaDb(config) });
  try {
    const passwordHash = await bcrypt.hash(sandi, 12);
    const { count } = await db.user.updateMany({
      where: { email: { in: AKUN } },
      data: { passwordHash },
    });
    console.log(`Selesai: sandi ${count} dari ${AKUN.length} akun diganti.`);
    if (count < AKUN.length) console.log("Sebagian akun tidak ada di database ini.");
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Gagal, tidak ada yang diubah:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
