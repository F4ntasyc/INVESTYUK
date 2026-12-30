// Rate limit in-memory (jendela tetap). Cukup untuk satu instance server
// (deploy lokal Docker). Untuk multi-instance, ganti dengan Redis.
type Bucket = { count: number; resetAt: number };

const globalForRl = globalThis as unknown as { rl?: Map<string, Bucket> };
const buckets = (globalForRl.rl ??= new Map<string, Bucket>());

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { ok: boolean; retryAfterSec: number } {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 5000) {
      for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
    }
    return { ok: true, retryAfterSec: 0 };
  }
  b.count += 1;
  return b.count <= limit
    ? { ok: true, retryAfterSec: 0 }
    : { ok: false, retryAfterSec: Math.ceil((b.resetAt - now) / 1000) };
}

export function resetRateLimit(key: string) {
  buckets.delete(key);
}

export const ALAMAT_TIDAK_DIKETAHUI = "unknown";
/** Pengali jatah saat alamat tidak diketahui, karena jatah itu dipakai bersama semua orang. */
export const JATAH_BERSAMA = 20;

/** Batas per alamat klien (`ip` dari getClientIp). */
export function rateLimitAlamat(nama: string, ip: string, limit: number, windowMs: number) {
  const bersama = ip === ALAMAT_TIDAK_DIKETAHUI ? JATAH_BERSAMA : 1;
  return rateLimit(`${nama}:${ip}`, limit * bersama, windowMs);
}

const LOGIN_JENDELA_MS = 15 * 60 * 1000;
export const LOGIN_PER_ALAMAT = 5;
export const LOGIN_PER_EMAIL = 20;
const kunciLogin = (ip: string, email: string) => [`login:${ip}:${email}`, `login:email:${email}`];

/**
 * Dua batas percobaan login: per alamat + email, lalu per email dari alamat mana pun. Percobaan
 * yang sudah ditolak batas pertama tidak menghabiskan jatah email milik pemilik akun.
 */
export function batasLogin(ip: string, email: string) {
  const [alamat, semua] = kunciLogin(ip, email);
  const izin = rateLimit(alamat, LOGIN_PER_ALAMAT, LOGIN_JENDELA_MS);
  return izin.ok ? rateLimit(semua, LOGIN_PER_EMAIL, LOGIN_JENDELA_MS) : izin;
}

/** Login berhasil: kedua hitungan dihapus. */
export function resetBatasLogin(ip: string, email: string) {
  kunciLogin(ip, email).forEach(resetRateLimit);
}
