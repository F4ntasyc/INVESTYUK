/**
 * Satu-satunya daftar gambar situs.
 * Saat aset asli (jpg/png/webp) datang: taruh file di public/images/, ubah `src`
 * (dan `width`/`height`) di sini, lalu catat sumber + lisensinya di README (Atribusi).
 *
 * `altKey` adalah key terjemahan di namespace `common`, contoh:
 *   const t = await getTranslations("common");
 *   <Image src={images.logo.src} alt={t(images.logo.altKey)} ... />
 */
export type SiteImage = {
  src: string;
  width: number;
  height: number;
  altKey: `images.${string}`;
  /** true selama masih placeholder SVG */
  placeholder: boolean;
};

export const images = {
  logo: {
    src: "/images/logo-mark.png",
    width: 512,
    height: 512,
    altKey: "images.logo",
    placeholder: false,
  },
  inquiryGedung: {
    src: "/images/inquiry-gedung.svg",
    width: 600,
    height: 400,
    altKey: "images.inquiryGedung",
    placeholder: true,
  },
  /** Gambar umum per sektor (key = slug sektor). Dipakai seed untuk peluang yang belum punya foto. */
  sektor: {
    pertanian: {
      src: "/images/sektor/pertanian.svg",
      width: 800,
      height: 500,
      altKey: "images.sektor.pertanian",
      placeholder: true,
    },
    perikanan: {
      src: "/images/sektor/perikanan.svg",
      width: 800,
      height: 500,
      altKey: "images.sektor.perikanan",
      placeholder: true,
    },
    pariwisata: {
      src: "/images/sektor/pariwisata.svg",
      width: 800,
      height: 500,
      altKey: "images.sektor.pariwisata",
      placeholder: true,
    },
    industri: {
      src: "/images/sektor/industri.svg",
      width: 800,
      height: 500,
      altKey: "images.sektor.industri",
      placeholder: true,
    },
    perdagangan: {
      src: "/images/sektor/perdagangan.svg",
      width: 800,
      height: 500,
      altKey: "images.sektor.perdagangan",
      placeholder: true,
    },
    energi: {
      src: "/images/sektor/energi.svg",
      width: 800,
      height: 500,
      altKey: "images.sektor.energi",
      placeholder: true,
    },
    "ekonomi-kreatif": {
      src: "/images/sektor/ekonomi-kreatif.svg",
      width: 800,
      height: 500,
      altKey: "images.sektor.ekonomiKreatif",
      placeholder: true,
    },
  },
} as const satisfies {
  logo: SiteImage;
  inquiryGedung: SiteImage;
  sektor: Record<string, SiteImage>;
};

/**
 * Foto peluang di public/images/peluang/ (nama file = slug), ilustrasi buatan AI.
 * Dipakai seed untuk mengisi database; halaman membaca path foto dari database,
 * supaya foto yang diunggah lewat dashboard ikut tampil.
 */
const FOTO_PELUANG = [
  "budidaya-lele-bioflok",
  "cold-storage-hasil-perikanan",
  "dermaga-wisata-bahari-teluk",
  "glamping-tepi-pantai",
  "homestay-wisata-pantai",
  "kawasan-industri-pengolahan-perikanan",
  "kawasan-industri-terpadu",
  "kawasan-studio-film-dan-animasi",
  "kawasan-wisata-terpadu-teluk-lazuardi",
  "kebun-buah-petik-sendiri",
  "kedai-oleh-oleh-khas",
  "keramba-jaring-apung-nila",
  "pabrik-pakan-ikan",
  "pabrik-pengolahan-hasil-pertanian-terpadu",
  "pabrik-pengolahan-kopi",
  "pabrik-pengolahan-susu",
  "pabrik-tepung-mocaf",
  "pasar-modern-kota-harapan",
  "pembangkit-listrik-panas-bumi",
  "pembangunan-resort-pantai",
  "pengembangan-agrowisata-hortikultura",
  "pengolahan-ikan-asap",
  "pengolahan-keripik-singkong",
  "penyulingan-minyak-atsiri",
  "pltmh-sungai-damar",
  "plts-atap-untuk-umkm",
  "plts-skala-utilitas-padang-seroja",
  "pusat-belanja-dan-hotel-kota-harapan",
  "pusat-kreatif-kota-harapan",
  "pusat-snorkeling-dan-selam",
  "resor-butik-lembah-cempaka",
  "rumah-kaca-sayuran-hidroponik",
  "rumah-produksi-batik-tulis",
  "rumah-sangrai-kopi-rakyat",
  "sentra-pengolahan-rumput-laut",
  "studio-kriya-anyaman-bambu",
  "tambak-udang-vaname-skala-kecil",
] as const;

/** Path foto peluang; null bila belum ada fotonya. */
export function fotoPeluang(slug: string): string | null {
  return FOTO_PELUANG.some((s) => s === slug) ? `/images/peluang/${slug}.webp` : null;
}
