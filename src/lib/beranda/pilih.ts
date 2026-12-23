// Pemilihan peluang untuk Beranda. Fungsi murni: tidak mengakses database.

type Dasar = {
  id: number;
  featured: boolean;
  investmentValue: bigint;
  publishedAt: Date | null;
};

/** Satu peluang per kecamatan: unggulan dulu, lalu nilai terbesar, lalu id terkecil. */
export function pilihPerKecamatan<T extends Dasar & { district: { slug: string } }>(
  peluang: readonly T[],
): T[] {
  const terpilih = new Map<string, T>();
  for (const o of peluang) {
    const lama = terpilih.get(o.district.slug);
    if (!lama || lebihUtama(o, lama)) terpilih.set(o.district.slug, o);
  }
  return [...terpilih.values()];
}

function lebihUtama(a: Dasar, b: Dasar): boolean {
  if (a.featured !== b.featured) return a.featured;
  if (a.investmentValue !== b.investmentValue) return a.investmentValue > b.investmentValue;
  return a.id < b.id;
}

/** Peluang unggulan dulu, sisanya dilengkapi dengan yang terbaru. */
export function pilihUnggulan<T extends Dasar>(peluang: readonly T[], jumlah: number): T[] {
  const waktu = (o: Dasar) => o.publishedAt?.getTime() ?? 0;
  return [...peluang]
    .sort(
      (a, b) => Number(b.featured) - Number(a.featured) || waktu(b) - waktu(a) || b.id - a.id,
    )
    .slice(0, jumlah);
}
