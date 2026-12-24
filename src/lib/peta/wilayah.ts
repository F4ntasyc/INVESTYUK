// Tiga karakter wilayah Kabupaten ABC. Hanya pengelompokan tampilan; tidak ada di database.

export type Wilayah = "pegunungan" | "kota" | "pesisir";

export const WILAYAH: readonly { kunci: Wilayah; kecamatan: readonly string[] }[] = [
  { kunci: "pegunungan", kecamatan: ["gunung-damar", "bukit-kenanga", "lembah-cempaka"] },
  { kunci: "kota", kecamatan: ["kota-harapan", "sari-mekar", "padang-seroja"] },
  { kunci: "pesisir", kecamatan: ["muara-sentosa", "teluk-lazuardi", "pantai-karang-biru"] },
];

/**
 * Kelompokkan apa saja menurut wilayah kecamatannya. Kecamatan yang belum punya wilayah
 * (baru ditambahkan di database) masuk kelompok terakhir dengan `kunci` null.
 */
export function perWilayah<T>(
  daftar: readonly T[],
  slug: (isi: T) => string,
): { kunci: Wilayah | null; isi: T[] }[] {
  const kelompok = WILAYAH.map(({ kunci, kecamatan }) => ({
    kunci: kunci as Wilayah | null,
    isi: kecamatan.flatMap((k) => daftar.filter((d) => slug(d) === k)),
  }));
  const dikenal = new Set(WILAYAH.flatMap((w) => w.kecamatan));
  const sisa = daftar.filter((d) => !dikenal.has(slug(d)));
  return [...kelompok, { kunci: null, isi: sisa }].filter((k) => k.isi.length > 0);
}
