// Peta kepulauan Kabupaten ABC (fiktif): slug (sama dengan tabel districts), titik tengah,
// dan kotak batas tiap kecamatan. Garis pantainya ada di public/images/peta-kabupaten.svg.

export const PETA_VIEW_BOX = "40 0 1580 735";
/** Batas daratan seluruh peta: [x0, y0, x1, y1]. */
export const PETA_BATAS = [52, 18, 1609, 715] as const;

export type KecamatanPeta = {
  slug: string;
  nama: string;
  tengah: readonly [number, number];
  /** [x0, y0, x1, y1] */
  kotak: readonly [number, number, number, number];
};

export const KECAMATAN_PETA: readonly KecamatanPeta[] = [
  {
    slug: "lembah-cempaka",
    nama: "Lembah Cempaka",
    tengah: [523, 251],
    kotak: [386, 73.8, 634, 436.8],
  },
  {
    slug: "gunung-damar",
    nama: "Gunung Damar",
    tengah: [680, 177],
    kotak: [553.8, 18, 938.8, 292.5],
  },
  {
    slug: "kota-harapan",
    nama: "Kota Harapan",
    tengah: [782, 345],
    kotak: [642.2, 233.8, 919.2, 487.8],
  },
  {
    slug: "bukit-kenanga",
    nama: "Bukit Kenanga",
    tengah: [905, 205],
    kotak: [795, 45, 1205, 294.8],
  },
  {
    slug: "padang-seroja",
    nama: "Padang Seroja",
    tengah: [1043, 317],
    kotak: [911, 204.8, 1205, 492.5],
  },
  {
    slug: "sari-mekar",
    nama: "Sari Mekar",
    tengah: [259, 283],
    kotak: [52.2, 103, 413.8, 571.8],
  },
  {
    slug: "pantai-karang-biru",
    nama: "Pantai Karang Biru",
    tengah: [740, 597],
    kotak: [388, 464, 983.5, 714.5],
  },
  {
    slug: "muara-sentosa",
    nama: "Muara Sentosa",
    tengah: [1402, 187],
    kotak: [1200, 44, 1608.8, 410.8],
  },
  {
    slug: "teluk-lazuardi",
    nama: "Teluk Lazuardi",
    tengah: [1308, 372],
    kotak: [1031.2, 294.2, 1518.2, 641.5],
  },
];

const PER_SLUG = new Map(KECAMATAN_PETA.map((k) => [k.slug, k]));

/** undefined bila kecamatan di database belum ada di peta: tampil tanpa bentuk. */
export function cariKecamatan(slug: string): KecamatanPeta | undefined {
  return PER_SLUG.get(slug);
}
