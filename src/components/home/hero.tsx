import { getLocale, getTranslations } from "next-intl/server";
import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { aman, getTurHero } from "@/lib/data/beranda";
import { getHomeStats } from "@/lib/data/opportunities";
import { formatNumber } from "@/lib/format";
import { HeroPanggung } from "./hero-panggung";

/** Angka berputar murni CSS: tiap digit adalah pita 0-9 yang bergeser ke angkanya. */
function AngkaBerputar({ teks, urutan }: { teks: string; urutan: number }) {
  return (
    <>
      <span className="sr-only">{teks}</span>
      <span className="odo" aria-hidden style={{ "--w": urutan } as React.CSSProperties}>
        {[...teks].map((d, i) =>
          /\d/.test(d) ? (
            <span key={i} className="odo-digit">
              <em>{d}</em>
              <i style={{ "--d": Number(d) + 10, "--n": i } as React.CSSProperties}>
                {[..."01234567890123456789"].map((x, j) => (
                  <b key={j}>{x}</b>
                ))}
              </i>
            </span>
          ) : (
            <span key={i}>{d}</span>
          ),
        )}
      </span>
    </>
  );
}

export async function Hero() {
  const t = await getTranslations("beranda.hero");
  const locale = (await getLocale()) as Locale;
  const [stats, peta] = await Promise.all([
    aman("statistik", getHomeStats()),
    aman("kartu hero", getTurHero(locale)),
  ]);

  // Dipilih supaya menghasilkan peluang di kedua bahasa.
  const contoh = [t("contoh1"), t("contoh2"), t("contoh3"), t("contoh4")];
  const angka = stats && [
    { label: t("peluang"), n: stats.opportunities },
    { label: t("kecamatan"), n: stats.districts },
    { label: t("sektor"), n: stats.sectors },
    { label: t("inquiry"), n: stats.inquiries },
  ];

  return (
    <section className="hero" aria-labelledby="hero-title">
      <HeroPanggung
        aksi={getPathname({ href: "/peluang", locale })}
        contoh={contoh}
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
            {angka ? (
              <dl aria-label={t("statistik")}>
                {angka.map(({ label, n }, i) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>
                      <AngkaBerputar teks={formatNumber(n, locale)} urutan={i} />
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <span />
            )}
            <p>{t("fiktif")}</p>
          </div>
        }
      />
    </section>
  );
}
