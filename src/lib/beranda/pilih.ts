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

/** Jumlah nilai investasi per kelompok, dari yang terbesar (seri: urutan kemunculan). */
export function nilaiPer<T extends { investmentValue: bigint }, K>(
  peluang: readonly T[],
  kelompok: (o: T) => { kunci: number; isi: K },
): { kunci: number; isi: K; nilai: bigint }[] {
  const jumlah = new Map<number, { kunci: number; isi: K; nilai: bigint }>();
  for (const o of peluang) {
    const { kunci, isi } = kelompok(o);
    const lama = jumlah.get(kunci);
    if (lama) lama.nilai += o.investmentValue;
    else jumlah.set(kunci, { kunci, isi, nilai: o.investmentValue });
  }
  return [...jumlah.values()].sort((a, b) =>
    a.nilai === b.nilai ? 0 : a.nilai > b.nilai ? -1 : 1,
  );
}

/** Nilai terkecil dan terbesar, dan posisi tiap nilai di antaranya (0..1). */
export function sebaran(nilai: readonly number[], logaritmik = false) {
  const skala = (v: number) => (logaritmik ? Math.log10(Math.max(v, 1)) : v);
  const min = Math.min(...nilai);
  const maks = Math.max(...nilai);
  const lebar = skala(maks) - skala(min);
  return {
    min,
    maks,
    posisi: nilai.map((v) => (lebar > 0 ? (skala(v) - skala(min)) / lebar : 0.5)),
  };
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
