import { getLocale, getTranslations } from "next-intl/server";
import { PetaKabupaten } from "@/components/site/peta-kabupaten";
import { SectorIcon } from "@/components/site/sector-icon";
import type { Locale } from "@/i18n/routing";
import {
  aman,
  getInquiryPerStatus,
  getLangkahProsedur,
  getNilaiPerKecamatan,
  getNilaiPerSektor,
  getNilaiTerbesar,
} from "@/lib/data/beranda";
import { getArticles } from "@/lib/data/content";
import { formatNumber } from "@/lib/format";
import { AksesInteraktif, type ButirAkses } from "./akses-interaktif";

const JUMLAH_BARIS = 6;

type Baris = { key: string | number; kiri: React.ReactNode; kanan?: string };

export async function AksesCepat() {
  const t = await getTranslations("beranda.akses");
  const ti = await getTranslations("beranda.inquiry");
  const locale = (await getLocale()) as Locale;
  // Tiap cuplikan berdiri sendiri: yang gagal hanya mengosongkan panelnya.
  const [sektor, nilai, kecamatan, prosedur, inquiry, edukasi] = await Promise.all([
    aman("nilai per sektor", getNilaiPerSektor(locale)),
    aman("nilai terbesar", getNilaiTerbesar(locale, JUMLAH_BARIS)),
    aman("nilai per kecamatan", getNilaiPerKecamatan(locale, JUMLAH_BARIS)),
    aman("prosedur", getLangkahProsedur(locale)),
    aman("inquiry per status", getInquiryPerStatus()),
    aman("artikel", getArticles(locale)),
  ]);
  const angka = (n: number) => formatNumber(n, locale);
  const hitung = (n: number | undefined, satuan: Parameters<typeof t>[0]) =>
    n === undefined ? null : { angka: angka(n), satuan: t(satuan, { n }) };

  const panel = (judul: string, baris: Baris[] | undefined) => (
    <div className="akses-kartu">
      <h3>{judul}</h3>
      {baris?.length ? (
        <ul>
          {baris.map((b, i) => (
            <li key={b.key} style={{ "--i": i } as React.CSSProperties}>
              <span>{b.kiri}</span>
              {b.kanan ? <b>{b.kanan}</b> : null}
            </li>
          ))}
        </ul>
      ) : (
        <p>{t("kosong")}</p>
      )}
    </div>
  );

  const butir: ButirAkses[] = [
    {
      key: "sektor",
      href: "/sektor",
      judul: t("sektor"),
      hitungan: hitung(sektor?.jumlah, "sektorKet"),
      panel: panel(
        t("sektorPanel"),
        sektor?.teratas.map((s) => ({
          key: s.id,
          kiri: (
            <>
              <SectorIcon name={s.ikon} />
              {s.nama}
            </>
          ),
          kanan: s.nilai,
        })),
      ),
    },
    {
      key: "peluang",
      href: "/peluang",
      judul: t("peluang"),
      hitungan: hitung(nilai?.total, "peluangKet"),
      panel: panel(
        t("peluangPanel"),
        nilai?.teratas.map((o) => ({ key: o.id, kiri: o.judul, kanan: o.nilai })),
      ),
    },
    {
      key: "lokasi",
      href: "/peluang?tampilan=peta",
      judul: t("lokasi"),
      hitungan: hitung(kecamatan?.jumlah, "lokasiKet"),
      panel: panel(
        t("lokasiPanel"),
        kecamatan?.teratas.map((k) => ({ key: k.id, kiri: k.nama, kanan: k.nilai })),
      ),
    },
    {
      key: "prosedur",
      href: "/prosedur",
      judul: t("prosedur"),
      hitungan: hitung(prosedur?.length, "prosedurKet"),
      panel: panel(
        t("prosedurPanel"),
        prosedur?.slice(0, 7).map((s, i) => ({ key: s.id, kiri: `${i + 1}. ${s.judul}` })),
      ),
    },
    {
      key: "lacak",
      href: "/lacak",
      judul: t("lacak"),
      hitungan: hitung(
        inquiry?.reduce((a, q) => a + q.jumlah, 0),
        "lacakKet",
      ),
      panel: panel(
        t("lacakPanel"),
        inquiry?.map((q) => ({ key: q.status, kiri: ti(q.status), kanan: angka(q.jumlah) })),
      ),
    },
    {
      key: "edukasi",
      href: "/edukasi",
      judul: t("edukasi"),
      hitungan: hitung(edukasi?.articles.length, "edukasiKet"),
      panel: panel(
        t("edukasiPanel"),
        edukasi?.articles
          .slice(0, 5)
          .map((a) => ({ key: a.id, kiri: a.title, kanan: t("menit", { n: a.readingMinutes }) })),
      ),
    },
  ];

  return (
    <section className="bagian" aria-labelledby="akses-title">
      <h2 id="akses-title" className="sr-only">
        {t("judul")}
      </h2>
      <AksesInteraktif
        butir={butir}
        latar={<PetaKabupaten className="akses-peta" preserveAspectRatio="xMidYMid slice" />}
      />
    </section>
  );
}
