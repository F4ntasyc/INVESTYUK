import { getLocale, getTranslations } from "next-intl/server";
import { AngkaBesar } from "@/components/site/angka-besar";
import type { Locale } from "@/i18n/routing";
import { aman, getAngkaInvestor } from "@/lib/data/beranda";
import { formatNumber, pecahRupiah } from "@/lib/format";

/** Empat angka utama untuk investor, masing-masing dengan satu kalimat penjelas. */
export async function PitaAngka() {
  const t = await getTranslations("beranda.pita");
  const locale = (await getLocale()) as Locale;
  const data = await aman("angka investor", getAngkaInvestor());
  if (!data) return null;

  const angka = (n: number) => formatNumber(n, locale);
  const { total, modal, roi, balikModal, pekerja } = data;
  const rentang = (a: number, b: number) => (a === b ? angka(a) : `${angka(a)}–${angka(b)}`);

  // `n` = jumlah peluang di balik kalimatnya; kalimat yang jumlahnya 0 tidak tampil.
  const kolom = [
    {
      key: "modal",
      nilai: <AngkaBesar nilai={pecahRupiah(BigInt(modal.min), locale)} />,
      n: modal.kecil,
      ket: t("modalKet", { n: modal.kecil, total }),
    },
    {
      key: "roi",
      nilai: `${rentang(roi.min, roi.maks)}%`,
      n: roi.tinggi,
      ket: t("roiKet", { n: roi.tinggi }),
    },
    {
      key: "balikModal",
      nilai: t("rentangTahun", { rentang: rentang(balikModal.min, balikModal.maks) }),
      n: balikModal.cepat,
      ket: t("balikModalKet", { n: balikModal.cepat }),
    },
    ...(pekerja.jumlah > 0
      ? [
          {
            key: "pekerja",
            nilai: (
              <AngkaBesar
                nilai={{ awalan: "", angka: angka(pekerja.jumlah), satuan: t("orang") }}
              />
            ),
            n: pekerja.peluang,
            ket: t("pekerjaKet", { n: pekerja.peluang }),
          },
        ]
      : []),
  ];

  return (
    <section className="pita" aria-labelledby="pita-title">
      <h2 id="pita-title" className="sr-only">
        {t("judul")}
      </h2>
      <dl className="pita-kolom">
        {kolom.map((k) => (
          <div key={k.key}>
            <dt>{t(k.key as "modal")}</dt>
            <dd>
              <strong>{k.nilai}</strong>
              {k.n > 0 ? <span>{k.ket}</span> : null}
            </dd>
          </div>
        ))}
      </dl>
      <p>{t("catatan")}</p>
    </section>
  );
}
