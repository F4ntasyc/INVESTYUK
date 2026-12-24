import { getLocale, getTranslations } from "next-intl/server";
import { KartuArtikel } from "@/components/content/kartu-artikel";
import { KeteranganFoto } from "@/components/site/kartu-peluang";
import { gambarArtikel } from "@/config/artikel";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { aman } from "@/lib/data/beranda";
import { getArticles } from "@/lib/data/content";
import { JedaLuarLayar } from "./jeda-luar-layar";

const JUMLAH = 3;

export async function Edukasi() {
  const t = await getTranslations("beranda.edukasi");
  const locale = (await getLocale()) as Locale;
  const data = await aman("edukasi", getArticles(locale));
  const artikel = data?.articles.slice(0, JUMLAH) ?? [];

  return (
    <section className="bagian" aria-labelledby="edukasi-title">
      <div className="bagian-judul">
        <h2 id="edukasi-title">{t("judul")}</h2>
        <Link href="/edukasi" className="tautan">
          {t("semua")}
        </Link>
      </div>
      {artikel.length > 0 ? (
        <>
          <JedaLuarLayar className="artikel">
            {artikel.map((a) => (
              <li key={a.id}>
                <KartuArtikel
                  artikel={a}
                  sizes="(width >= 1000px) 30vw, (width >= 640px) 45vw, 90vw"
                />
              </li>
            ))}
          </JedaLuarLayar>
          {artikel.some((a) => gambarArtikel(a.slug).foto) ? <KeteranganFoto /> : null}
        </>
      ) : (
        <p className="bagian-kosong">{t("kosong")}</p>
      )}
    </section>
  );
}
