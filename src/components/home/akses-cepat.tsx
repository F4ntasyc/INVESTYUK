import { getLocale, getTranslations } from "next-intl/server";
import { PetaKabupaten } from "@/components/site/peta-kabupaten";
import { SectorIcon } from "@/components/site/sector-icon";
import type { Locale } from "@/i18n/routing";
import {
  aman,
  getInquiryPerStatus,
  getLangkahProsedur,
  getNilaiTerbesar,
  getPeluangPerKecamatan,
} from "@/lib/data/beranda";
import { getArticles, getSectorsWithCounts } from "@/lib/data/content";
import { formatNumber } from "@/lib/format";
import { AksesInteraktif, type ButirAkses } from "./akses-interaktif";

type Baris = { key: string | number; kiri: React.ReactNode; kanan?: string };

export async function AksesCepat() {
  const t = await getTranslations("beranda.akses");
  const ti = await getTranslations("beranda.inquiry");
  const locale = (await getLocale()) as Locale;
  // Tiap cuplikan berdiri sendiri: yang gagal hanya mengosongkan panelnya.
  const [sektor, nilai, kecamatan, prosedur, inquiry, edukasi] = await Promise.all([
    aman("peluang per sektor", getSectorsWithCounts(locale)),
    aman("nilai terbesar", getNilaiTerbesar(locale, 5)),
    aman("peluang per kecamatan", getPeluangPerKecamatan()),
    aman("prosedur", getLangkahProsedur(locale)),
    aman("inquiry per status", getInquiryPerStatus()),
    aman("artikel", getArticles(locale)),
  ]);
  const angka = (n: number) => formatNumber(n, locale);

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
      ket: sektor ? t("sektorKet", { n: sektor.length }) : null,
      panel: panel(
        t("sektorPanel"),
        sektor?.map((s) => ({
          key: s.id,
          kiri: (
            <>
              <SectorIcon name={s.icon} />
              {s.name}
            </>
          ),
          kanan: angka(s.opportunityCount),
        })),
      ),
    },
    {
      key: "peluang",
      href: "/peluang",
      judul: t("peluang"),
      ket: nilai ? t("peluangKet", { n: nilai.total }) : null,
      panel: panel(
        t("peluangPanel"),
        nilai?.teratas.map((o) => ({ key: o.id, kiri: o.title, kanan: o.value })),
      ),
    },
    {
      key: "lokasi",
      href: "/peluang?tampilan=peta",
      judul: t("lokasi"),
      ket: kecamatan ? t("lokasiKet", { n: kecamatan.length }) : null,
      panel: panel(
        t("lokasiPanel"),
        kecamatan?.map((k) => ({ key: k.slug, kiri: k.nama, kanan: angka(k.jumlah) })),
      ),
    },
    {
      key: "prosedur",
      href: "/prosedur",
      judul: t("prosedur"),
      ket: prosedur ? t("prosedurKet", { n: prosedur.length }) : null,
      panel: panel(
        t("prosedurPanel"),
        prosedur?.slice(0, 7).map((s, i) => ({ key: s.id, kiri: `${i + 1}. ${s.judul}` })),
      ),
    },
    {
      key: "lacak",
      href: "/lacak",
      judul: t("lacak"),
      ket: t("lacakKet"),
      panel: panel(
        t("lacakPanel"),
        inquiry?.map((q) => ({ key: q.status, kiri: ti(q.status), kanan: angka(q.jumlah) })),
      ),
    },
    {
      key: "edukasi",
      href: "/edukasi",
      judul: t("edukasi"),
      ket: edukasi ? t("edukasiKet", { n: edukasi.articles.length }) : null,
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
