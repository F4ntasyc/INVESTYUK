import type { Messages } from "next-intl";

/**
 * Kelompok pesan yang tidak dipakai komponen browser di halaman publik. Tanpa ini semuanya ikut
 * dikirim di setiap halaman. Dashboard memasang penyedia pesannya sendiri. Dijaga oleh
 * tests/unit/pesan-klien.test.ts.
 */
export const HANYA_SERVER = [
  "metadata",
  "common",
  "nav",
  "footer",
  "home",
  "comingSoon",
  "dashboard",
  "dashboardAdmin",
] as const satisfies readonly (keyof Messages)[];

export function pesanPublik(semua: Messages) {
  const pesan: Partial<Messages> = { ...semua };
  for (const kunci of HANYA_SERVER) delete pesan[kunci];
  return pesan;
}
