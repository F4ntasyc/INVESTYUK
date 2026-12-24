/**
 * Mengisi "{nama}" pada pesan sederhana (t.raw) di komponen klien. Pesan dengan argumen lewat
 * t() memuat parser ICU dan data Intl saat hidrasi, yang mahal di HP; untuk jamak atau
 * format angka tetap pakai t() di server.
 */
export function isi(pesan: string, nilai: Record<string, string | number>): string {
  return pesan.replace(/\{(\w+)\}/g, (utuh, kunci) => String(nilai[kunci] ?? utuh));
}
