import "server-only";
import { randomBytes } from "node:crypto";
import { hashVerificationToken } from "@/lib/auth/token-hash";
import { prisma } from "@/lib/prisma";

export { hashVerificationToken };

export type TokenPurpose = "verify" | "reset";

function makeIdentifier(purpose: TokenPurpose, email: string): string {
  return `${purpose}:${email.trim().toLowerCase()}`;
}

/**
 * Buat token acak 32 byte hex, hapus token lama untuk email & tujuan yang sama,
 * lalu simpan hash-nya di tabel `verification_tokens`.
 */
export async function issueToken(
  purpose: TokenPurpose,
  email: string,
  ttlMs: number,
): Promise<string> {
  const rawToken = randomBytes(32).toString("hex");
  const hashed = hashVerificationToken(rawToken);
  const identifier = makeIdentifier(purpose, email);
  const expires = new Date(Date.now() + ttlMs);

  await prisma.$transaction([
    prisma.verificationToken.deleteMany({ where: { identifier } }),
    prisma.verificationToken.create({
      data: { identifier, token: hashed, expires },
    }),
  ]);

  return rawToken;
}

/**
 * Verifikasi & konsumsi token sekali pakai. Mengembalikan email bila valid,
 * atau null bila tidak ditemukan / salah tujuan / kedaluwarsa.
 */
export async function consumeToken(
  purpose: TokenPurpose,
  rawToken: string,
): Promise<string | null> {
  const clean = rawToken.trim();
  if (!/^[a-f0-9]{64}$/i.test(clean)) return null;
  const hashed = hashVerificationToken(clean);
  const prefix = `${purpose}:`;

  const row = await prisma.verificationToken.findUnique({
    where: { token: hashed },
  });
  if (!row || !row.identifier.startsWith(prefix)) return null;

  // Hapus dulu secara atomik agar tidak bisa dipakai dua kali secara paralel.
  const deleted = await prisma.verificationToken.deleteMany({
    where: { token: hashed, identifier: row.identifier },
  });
  if (deleted.count !== 1) return null;
  if (row.expires.getTime() < Date.now()) return null;

  return row.identifier.slice(prefix.length);
}
