import { getLocale, getTranslations } from "next-intl/server";
import { bentukPeta } from "@/components/site/peta-kabupaten";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { aman } from "@/lib/data/beranda";
import { getArticles } from "@/lib/data/content";
import { cariKecamatan } from "@/lib/peta/kecamatan";
import { JedaLuarLayar } from "./jeda-luar-layar";

const TITIK_SOROT = [13, 14, 25];

// Ilustrasi bergerak lewat CSS (beranda.css) supaya ikut berhenti saat animasi dimatikan.
const GAMBAR = [
  <g key="titik">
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
  </g>,
  <g key="batang">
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
  </g>,
  <g key="peta" transform="translate(38 54) scale(.205) translate(-40 0)">
    <use className="ilus-peta" href={bentukPeta("semua")} />
    <circle
      className="ilus-denyut"
      cx={cariKecamatan("kota-harapan")?.tengah[0]}
      cy={cariKecamatan("kota-harapan")?.tengah[1]}
      r="26"
      data-sorot=""
    />
  </g>,
];

export async function Edukasi() {
  const t = await getTranslations("beranda.edukasi");
  const tk = await getTranslations("content.education.categories");
  // Kategori yang belum punya terjemahan ditampilkan apa adanya.
  const kategori = (k: string) => (tk.has(k as "dasar") ? tk(k as "dasar") : k);
  const locale = (await getLocale()) as Locale;
  const data = await aman("edukasi", getArticles(locale));
  const artikel = data?.articles.slice(0, GAMBAR.length) ?? [];

  return (
    <section className="bagian" aria-labelledby="edukasi-title">
      <div className="bagian-judul">
        <h2 id="edukasi-title">{t("judul")}</h2>
        <Link href="/edukasi" className="tautan">
          {t("semua")}
        </Link>
      </div>
      {artikel.length > 0 ? (
        <JedaLuarLayar className="artikel">
          {artikel.map((a, i) => (
            <li key={a.id}>
              <article className="kartu">
                <div className="kartu-gambar">
                  <svg
                    className="ilus"
                    viewBox="0 0 400 250"
                    preserveAspectRatio="xMidYMid slice"
                    aria-hidden="true"
                    focusable="false"
                  >
                    {GAMBAR[i]}
                  </svg>
                </div>
                <h3>
                  <Link href={`/edukasi/${a.slug}`}>{a.title}</Link>
                </h3>
                <p className="kartu-ket">
                  {a.category ? <span>{kategori(a.category)}</span> : null}
                  <span>{t("menit", { n: a.readingMinutes })}</span>
                </p>
              </article>
            </li>
          ))}
        </JedaLuarLayar>
      ) : (
        <p className="bagian-kosong">{t("kosong")}</p>
      )}
    </section>
  );
}
