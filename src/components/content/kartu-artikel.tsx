import Image from "next/image";
import { useTranslations } from "next-intl";
import { bentukPeta } from "@/components/site/peta-kabupaten";
import { gambarArtikel, type Ilustrasi } from "@/config/artikel";
import { Link } from "@/i18n/navigation";
import { cariKecamatan } from "@/lib/peta/kecamatan";

const TITIK_SOROT = [13, 14, 25];

// Ilustrasi bergerak lewat CSS (beranda.css) supaya ikut berhenti saat animasi dimatikan.
const ILUSTRASI: Record<Ilustrasi, React.ReactNode> = {
  titik: (
    <g>
      {Array.from({ length: 40 }, (_, i) => (
        <circle
          key={i}
          className="ilus-titik"
          cx={62 + (i % 10) * 31}
          cy={72 + Math.floor(i / 10) * 36}
          r="5"
          data-sorot={TITIK_SOROT.includes(i) ? "" : undefined}
          style={{ "--i": i % 10 } as React.CSSProperties}
        />
      ))}
    </g>
  ),
  batang: (
    <g>
      {Array.from({ length: 7 }, (_, i) => (
        <rect
          key={i}
          className="ilus-batang"
          x={70 + i * 40}
          y={190 - i * 20}
          width="18"
          height={20 + i * 20}
          rx="1"
          data-sorot={i === 6 ? "" : undefined}
          style={
            {
              "--i": i,
              "--tinggi": ((34 + i * 19) / (20 + i * 20)).toFixed(3),
            } as React.CSSProperties
          }
        />
      ))}
    </g>
  ),
  peta: (
    <g transform="translate(38 54) scale(.205) translate(-40 0)">
      <use className="ilus-peta" href={bentukPeta("semua")} />
      <circle
        className="ilus-denyut"
        cx={cariKecamatan("kota-harapan")?.tengah[0]}
        cy={cariKecamatan("kota-harapan")?.tengah[1]}
        r="26"
        data-sorot=""
      />
    </g>
  ),
};

/** Foto atau ilustrasi artikel menurut src/config/artikel.ts; hanya hiasan. */
export function GambarArtikel({
  slug,
  sizes,
  utama = false,
}: {
  slug: string;
  sizes: string;
  /** Gambar terbesar di layar pertama. */
  utama?: boolean;
}) {
  const { foto, ilustrasi } = gambarArtikel(slug);
  if (foto) {
    return <Image src={foto} alt="" fill sizes={sizes} preload={utama} />;
  }
  return (
    <svg
      className="ilus"
      viewBox="0 0 400 250"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      {ILUSTRASI[ilustrasi]}
    </svg>
  );
}

/** Kategori yang belum punya terjemahan ditampilkan apa adanya. */
export function useNamaKategori() {
  const t = useTranslations("content.education.categories");
  return (k: string) => (t.has(k as "dasar") ? t(k as "dasar") : k);
}

type Artikel = {
  slug: string;
  title: string;
  excerpt: string;
  category: string | null;
  readingMinutes: number;
};

/** Kartu artikel untuk Beranda, daftar Edukasi, dan "Artikel lain". */
export function KartuArtikel({
  artikel: a,
  sizes,
  judul: Judul = "h3",
  ringkasan = false,
  tanggal,
  utama = false,
}: {
  artikel: Artikel;
  sizes: string;
  judul?: "h2" | "h3";
  /** Tampilkan kalimat pembukanya. */
  ringkasan?: boolean;
  tanggal?: string;
  utama?: boolean;
}) {
  const t = useTranslations("content.education");
  const kategori = useNamaKategori();
  return (
    <article className="kartu">
      <div className="kartu-gambar" data-foto={gambarArtikel(a.slug).foto ? "" : undefined}>
        <GambarArtikel slug={a.slug} sizes={sizes} utama={utama} />
      </div>
      <div className="kartu-isi">
        <Judul>
          <Link href={`/edukasi/${a.slug}`}>{a.title}</Link>
        </Judul>
        {ringkasan && a.excerpt ? <p>{a.excerpt}</p> : null}
        <p className="kartu-ket">
          {a.category ? <span>{kategori(a.category)}</span> : null}
          {tanggal ? <span>{tanggal}</span> : null}
          <span>{t("readingTime", { minutes: a.readingMinutes })}</span>
        </p>
      </div>
    </article>
  );
}
