import { randomInt } from "node:crypto";

// Tanpa karakter yang mudah tertukar (0/O, 1/I/L). Format: INV-XXXX-XXXX-XX
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

function chunk(n: number) {
  let s = "";
  for (let i = 0; i < n; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}

export function generateTrackingCode() {
  return `INV-${chunk(4)}-${chunk(4)}-${chunk(2)}`;
}

/** Normalisasi input pengguna: huruf besar, spasi dibuang. */
export function normalizeTrackingCode(input: string) {
  return input.trim().toUpperCase().replace(/\s+/g, "");
}
