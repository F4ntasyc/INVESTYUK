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

const BATAS_MODAL = 1_000_000_000;
const ROI_TINGGI = 20;
const BALIK_MODAL_CEPAT = 5;

/** Empat angka utama dan jumlah peluang di baliknya; null bila belum ada peluang. */
export function angkaInvestor(
  peluang: readonly { modal: number; roi: number; balikModal: number; pekerja: number | null }[],
) {
  if (peluang.length === 0) return null;
  const roi = peluang.map((o) => o.roi);
  const balikModal = peluang.map((o) => o.balikModal);
  const pekerja = peluang.flatMap((o) => (o.pekerja === null ? [] : [o.pekerja]));
  return {
    total: peluang.length,
    modal: {
      min: Math.min(...peluang.map((o) => o.modal)),
      /** Di bawah Rp1 miliar. */
      kecil: peluang.filter((o) => o.modal < BATAS_MODAL).length,
    },
    roi: {
      min: Math.min(...roi),
      maks: Math.max(...roi),
      /** 20% atau lebih. */
      tinggi: roi.filter((n) => n >= ROI_TINGGI).length,
    },
    balikModal: {
      min: Math.min(...balikModal),
      maks: Math.max(...balikModal),
      /** Paling lama 5 tahun. */
      cepat: balikModal.filter((n) => n <= BALIK_MODAL_CEPAT).length,
    },
    /** `peluang` = yang benar-benar punya data pekerja. */
    pekerja: { jumlah: pekerja.reduce((a, b) => a + b, 0), peluang: pekerja.length },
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
