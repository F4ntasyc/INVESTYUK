import { fotoPeluang } from "./images";

export type Ilustrasi = "titik" | "batang" | "peta";

type IsiArtikel = {
  /** Slug peluang yang fotonya dipakai. Diisi salah satu: foto atau ilustrasi. */
  foto?: string;
  ilustrasi?: Ilustrasi;
  /** Langkah berikutnya di akhir artikel; `teks` = key di content.education.next. */
  lanjut: { href: string; teks: LanjutKey };
};

export type LanjutKey =
  | "peluang"
  | "roi"
  | "prosedur"
  | "potensi"
  | "pertanian"
  | "banding"
  | "inquiry"
  | "cari";

/** Gambar dan langkah berikutnya per artikel, menurut slug. */
export const ARTIKEL: Record<string, IsiArtikel> = {
  "mengenal-investasi-daerah": {
    foto: "kawasan-industri-terpadu",
    lanjut: { href: "/peluang", teks: "peluang" },
  },
  "memahami-roi-dan-masa-balik-modal": {
    ilustrasi: "batang",
    lanjut: { href: "/peluang?urut=roi-desc", teks: "roi" },
  },
  "langkah-perizinan-berusaha": {
    foto: "pusat-kreatif-kota-harapan",
    lanjut: { href: "/prosedur", teks: "prosedur" },
  },
  "membaca-potensi-sektor-unggulan": {
    ilustrasi: "peta",
    lanjut: { href: "/potensi", teks: "potensi" },
  },
  "kemitraan-dengan-umkm-dan-petani-lokal": {
    foto: "rumah-sangrai-kopi-rakyat",
    lanjut: { href: "/peluang?sektor=pertanian", teks: "pertanian" },
  },
  "mengelola-risiko-investasi": {
    foto: "pltmh-sungai-damar",
    lanjut: { href: "/bandingkan", teks: "banding" },
  },
  "menyiapkan-studi-kelayakan-sederhana": {
    foto: "pasar-modern-kota-harapan",
    lanjut: { href: "/inquiry", teks: "inquiry" },
  },
  "cara-memakai-pencarian-cerdas-investyuk": {
    ilustrasi: "titik",
    lanjut: { href: "/peluang?q=lahan+perikanan+di+bawah+500+juta", teks: "cari" },
  },
};

/** Artikel yang tidak ada di peta memakai ilustrasi umum. */
export function gambarArtikel(slug: string): { foto: string | null; ilustrasi: Ilustrasi } {
  const isi = ARTIKEL[slug];
  return {
    foto: isi?.foto ? fotoPeluang(isi.foto) : null,
    ilustrasi: isi?.ilustrasi ?? "titik",
  };
}

export const lanjutArtikel = (slug: string): IsiArtikel["lanjut"] =>
  ARTIKEL[slug]?.lanjut ?? { href: "/peluang", teks: "peluang" };
