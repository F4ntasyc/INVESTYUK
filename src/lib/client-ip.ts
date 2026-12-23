import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";

/** IP klien dari header proxy (apa adanya; untuk rate limit saja). */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "unknown"
  );
}

/** Hash IP + AUTH_SECRET: IP mentah tidak disimpan (UU PDP, data minimal). */
export function hashIp(ip: string): string {
  return createHash("sha256")
    .update(`${process.env.AUTH_SECRET ?? ""}:${ip}`)
    .digest("hex")
    .slice(0, 32);
}
