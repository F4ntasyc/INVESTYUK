// Konfigurasi koneksi driver mariadb dari DATABASE_URL.
// Dipakai oleh src/lib/prisma.ts (aplikasi) dan prisma/seed.ts (impor relatif),
// jadi file ini sengaja tidak memakai alias "@/".

/** Subset PoolConfig milik driver `mariadb` yang kita isi. */
export type MariaDbPoolConfig = {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  allowPublicKeyRetrieval: boolean;
  connectionLimit: number;
  prepareCacheLength: number;
};

const KOLAM_BAWAAN = 10;
const KOLAM_MAKS = 100;

/** DATABASE_POOL_SIZE: 1 sampai 100; kosong atau tidak valid memakai bawaan. */
export function ukuranKolam(isi: string | undefined): number {
  const n = Number(isi);
  return Number.isInteger(n) && n >= 1 && n <= KOLAM_MAKS ? n : KOLAM_BAWAAN;
}

/**
 * Ubah `mysql://user:pass@host:port/db` menjadi objek config driver.
 *
 * Kenapa `allowPublicKeyRetrieval: true`:
 * MySQL 8 memakai autentikasi `caching_sha2_password`. Setelah MySQL baru
 * dinyalakan, cache autentikasinya kosong, sehingga login pertama butuh
 * "full authentication" (password dienkripsi dengan kunci RSA server).
 * Tanpa opsi ini driver menolak meminta kunci itu dan gagal dengan
 * ER_CANNOT_RETRIEVE_RSA_KEY, yang di Prisma muncul sebagai P2039
 * "pool failed to retrieve a connection from pool".
 *
 * Aman untuk koneksi lokal (Docker di laptop sendiri). Risikonya hanya
 * penyadapan (MITM) di jaringan yang tidak tepercaya; untuk hosting publik
 * nanti gunakan TLS ke database.
 */
export function mariadbConfigFromUrl(databaseUrl: string): MariaDbPoolConfig {
  let url: URL;
  try {
    url = new URL(databaseUrl);
  } catch {
    throw new Error(
      "DATABASE_URL tidak valid. Format: mysql://USER:PASSWORD@localhost:3307/investyuk",
    );
  }
  if (url.protocol !== "mysql:" && url.protocol !== "mariadb:") {
    throw new Error("DATABASE_URL harus diawali mysql:// (atau mariadb://).");
  }

  return {
    host: url.hostname,
    port: url.port ? Number(url.port) : 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.replace(/^\//, "")),
    allowPublicKeyRetrieval: true,
    connectionLimit: ukuranKolam(process.env.DATABASE_POOL_SIZE),
    // Adapter Prisma mematikan simpanan prepared statement (0). Setiap kueri lalu menutup
    // statement-nya, dan kueri berikutnya di koneksi itu tertahan sekitar 40 ms di jaringan.
    prepareCacheLength: 100,
  };
}
