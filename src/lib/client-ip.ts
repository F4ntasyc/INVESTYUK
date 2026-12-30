import "server-only";
import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { headers } from "next/headers";
import { ALAMAT_TIDAK_DIKETAHUI } from "@/lib/rate-limit";

/**
 * Alamat klien untuk rate limit. Header alamat bisa ditulis siapa saja, jadi yang dibaca hanya
 * header di TRUSTED_IP_HEADER, yaitu yang selalu ditimpa proxy di depan server. Env kosong, atau
 * isinya bukan satu alamat IP: "unknown".
 */
export async function getClientIp(): Promise<string> {
  const nama = process.env.TRUSTED_IP_HEADER?.trim().toLowerCase() ?? "";
  if (!/^[a-z0-9-]+$/.test(nama)) return ALAMAT_TIDAK_DIKETAHUI;
  const alamat = (await headers()).get(nama)?.trim() ?? "";
  return isIP(alamat) ? alamat : ALAMAT_TIDAK_DIKETAHUI;
}

/** Hash IP + AUTH_SECRET: IP mentah tidak disimpan (UU PDP, data minimal). */
export function hashIp(ip: string): string {
  return createHash("sha256")
    .update(`${process.env.AUTH_SECRET ?? ""}:${ip}`)
    .digest("hex")
    .slice(0, 32);
}
