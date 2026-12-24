import { getLocale, getTranslations } from "next-intl/server";
import { AngkaBerputar, AngkaBesar } from "@/components/site/angka-besar";
import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { aman, getTotalNilai, getTurHero } from "@/lib/data/beranda";
import { getHomeStats } from "@/lib/data/opportunities";
import { formatNumber, pecahRupiah } from "@/lib/format";
import { KECAMATAN_PETA } from "@/lib/peta/kecamatan";
import { HeroPanggung } from "./hero-panggung";

export async function Hero() {
  const t = await getTranslations("beranda.hero");
  const locale = (await getLocale()) as Locale;
  const [stats, total, peta] = await Promise.all([
    aman("statistik", getHomeStats()),
    aman("total nilai", getTotalNilai()),
    aman("kartu hero", getTurHero(locale)),
  ]);

  // Dipilih supaya menghasilkan peluang di kedua bahasa.
  const contoh = [t("contoh1"), t("contoh2"), t("contoh3"), t("contoh4")];
  const angka = stats && [
    { label: t("peluang"), n: stats.opportunities },
    { label: t("sektor"), n: stats.sectors },
    { label: t("kecamatan"), n: stats.districts },
    { label: t("inquiry"), n: stats.inquiries },
  ];

  return (
    <section className="hero" aria-labelledby="hero-title">
      <HeroPanggung
        aksi={getPathname({ href: "/peluang", locale })}
        contoh={contoh}
        labelPeta={t("peta", { n: KECAMATAN_PETA.length })}
        tur={peta?.tur ?? []}
        ikonSektor={peta?.ikonSektor ?? {}}
        kepala={
          <>
            <h1 id="hero-title">{t("judul")}</h1>
            <p className="hero-pengantar">{t("pengantar")}</p>
          </>
        }
        kaki={
          <div className="hero-kaki">
            {total !== null ? (
              <div>
                <p>{t("total")}</p>
                <AngkaBesar nilai={pecahRupiah(total, locale)} langsung />
              </div>
            ) : null}
            {angka ? (
              <dl aria-label={t("statistik")}>
                {angka.map(({ label, n }, i) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>
                      <span className="sr-only">{formatNumber(n, locale)}</span>
                      <span aria-hidden>
                        <AngkaBerputar teks={formatNumber(n, locale)} urutan={i + 1} />
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
        }
      />
    </section>
  );
}
