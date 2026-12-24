import { getLocale, getTranslations } from "next-intl/server";
import { AngkaBesar } from "@/components/site/angka-besar";
import type { Locale } from "@/i18n/routing";
import { aman, getAngkaInvestor } from "@/lib/data/beranda";
import { formatNumber, formatRupiahPendek, pecahRupiah } from "@/lib/format";
import { TumbuhSaatTampak } from "./tumbuh-saat-tampak";

const LEBAR = 300;
const TINGGI = 26;
const TEPI = 3;
/** Garis digabung per gelombang tumbuh, supaya 37 peluang cukup beberapa elemen. */
const GELOMBANG = 6;

/** Satu garis per peluang. Hanya hiasan: ujung skalanya tertulis di bawahnya. */
function Garis({ posisi }: { posisi: number[] }) {
  const jalur = Array.from({ length: GELOMBANG }, () => "");
  posisi.forEach((p, i) => {
    jalur[i % GELOMBANG] += `M${(TEPI + p * (LEBAR - 2 * TEPI)).toFixed(1)} 0V${TINGGI}`;
  });
  return (
    <svg viewBox={`0 0 ${LEBAR} ${TINGGI}`} preserveAspectRatio="none" aria-hidden="true">
      {jalur.map((d, i) =>
        d ? <path key={i} d={d} style={{ "--i": i } as React.CSSProperties} /> : null,
      )}
    </svg>
  );
}

/** Empat angka utama untuk investor, masing-masing dengan sebaran semua peluang terbit. */
export async function PitaAngka() {
  const t = await getTranslations("beranda.pita");
  const locale = (await getLocale()) as Locale;
  const data = await aman("angka investor", getAngkaInvestor());
  if (!data) return null;

  const angka = (n: number) => formatNumber(n, locale);
  const rupiah = (n: number) => formatRupiahPendek(BigInt(n), locale);
  const { modal, roi, balikModal, pekerja } = data;
  const rentang = (a: number, b: number) => (a === b ? angka(a) : `${angka(a)}–${angka(b)}`);

  const kolom = [
    {
      key: "modal",
      nilai: <AngkaBesar nilai={pecahRupiah(BigInt(modal.min), locale)} />,
      posisi: modal.posisi,
      ujung: [rupiah(modal.min), rupiah(modal.maks)],
    },
    {
      key: "roi",
      nilai: `${rentang(roi.min, roi.maks)}%`,
      posisi: roi.posisi,
      ujung: [`${angka(roi.min)}%`, `${angka(roi.maks)}%`],
    },
    {
      key: "balikModal",
      nilai: t("rentangTahun", { rentang: rentang(balikModal.min, balikModal.maks) }),
      posisi: balikModal.posisi,
      ujung: [t("tahun", { n: balikModal.min }), t("tahun", { n: balikModal.maks })],
    },
    ...(pekerja
      ? [
          {
            key: "pekerja",
            nilai: <AngkaBesar nilai={{ awalan: "", angka: angka(pekerja.jumlah), satuan: "" }} />,
            posisi: pekerja.posisi,
            ujung: [t("orang", { n: pekerja.min }), t("orang", { n: pekerja.maks })],
          },
        ]
      : []),
  ];

  return (
    <section className="pita" aria-labelledby="pita-title">
      <h2 id="pita-title" className="sr-only">
        {t("judul")}
      </h2>
      <TumbuhSaatTampak className="pita-kolom">
        {kolom.map((k) => (
          <div key={k.key}>
            <dt>{t(k.key as "modal")}</dt>
            <dd>
              <strong>{k.nilai}</strong>
              <Garis posisi={k.posisi} />
              <span className="pita-ujung">
                <span className="sr-only">{t("dari")} </span>
                <span>{k.ujung[0]}</span>
                <span className="sr-only"> {t("sampai")} </span>
                <span>{k.ujung[1]}</span>
              </span>
            </dd>
          </div>
        ))}
      </TumbuhSaatTampak>
      <p>{t("catatan")}</p>
    </section>
  );
}
