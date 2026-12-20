import { createHash } from "node:crypto";

/** Hash SHA-256 token mentah agar token di DB tidak bisa dipakai jika bocor. */
export function hashVerificationToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}
