const kataDari = (cari: string) => [
  ...new Set(cari.toLowerCase().split(/\s+/).filter(Boolean)),
];

/** true bila semua kata yang dicari ada di teks. */
export function cocokSemua(teks: string, cari: string): boolean {
  const kecil = teks.toLowerCase();
  return kataDari(cari).every((k) => kecil.includes(k));
}

/**
 * Memecah teks menjadi potongan biasa dan potongan yang cocok, untuk ditandai sebagai elemen
 * React. Kata yang dicari tidak pernah menjadi HTML atau pola regex.
 */
export function pecahTanda(teks: string, cari: string): { teks: string; cocok: boolean }[] {
  const kata = kataDari(cari).sort((a, b) => b.length - a.length);
  if (kata.length === 0) return [{ teks, cocok: false }];
  const pola = new RegExp(
    `(${kata.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`,
    "giu",
  );
  // split dengan satu kelompok: indeks ganjil selalu potongan yang cocok.
  return teks
    .split(pola)
    .map((t, i) => ({ teks: t, cocok: i % 2 === 1 }))
    .filter((p) => p.teks);
}
