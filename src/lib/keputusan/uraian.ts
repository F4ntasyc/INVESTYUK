// Paragraf uraian yang ditambahkan otomatis oleh data awal (prisma/seed-data/opportunities.ts).
// Lokasi, skala, dan catatan estimasi sudah punya tempat sendiri di halaman detail.
const BAWAAN: readonly RegExp[] = [
  /^\*\*Lokasi\.\*\* Kecamatan .+, Kabupaten ABC\.$/,
  /^\*\*Location\.\*\* .+ District, ABC Regency\.$/,
  /^\*\*Skala\.\*\* Peluang skala /,
  /^\*\*Scale\.\*\* A (small-business|mid-sized|large-scale) opportunity /,
  /^_Seluruh angka bersifat estimasi untuk simulasi, bukan nasihat keuangan\._$/,
  /^_All figures are estimates for simulation purposes, not financial advice\._$/,
];

/**
 * Buang paragraf bawaan saja. Kalimatnya dicocokkan, bukan hanya labelnya, supaya paragraf
 * "**Lokasi.** ..." yang ditulis sendiri lewat dashboard tetap tampil.
 */
export function saringUraian(markdown: string): string {
  return markdown
    .replace(/\r\n/g, "\n")
    .split(/\n[ \t]*\n/)
    .filter((p) => !BAWAAN.some((pola) => pola.test(p.trim())))
    .join("\n\n")
    .trim();
}
