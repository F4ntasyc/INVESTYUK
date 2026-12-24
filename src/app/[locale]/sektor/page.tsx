import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AjakanBiru } from "@/components/jelajah/ajakan-biru";
import { KontakDinas } from "@/components/jelajah/kontak-dinas";
import { PanggungSektor } from "@/components/jelajah/panggung-sektor";
import { SectorIcon } from "@/components/site/sector-icon";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import {
  baris,
  getDasar,
  getKetSektor,
  getSektorUrut,
  perKecamatan,
  tulisRingkasan,
} from "@/lib/data/jelajah";
import { formatNumber, formatRupiahPendek, pecahRupiah } from "@/lib/format";
import { ringkas } from "@/lib/peluang/saring";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/sektor">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "jelajah.sektor" });
  return { title: t("judul"), description: t("pengantar") };
}

export default async function SektorListPage({ params }: PageProps<"/[locale]/sektor">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const [t, tu, tp, ketSektor, { sektor }, urut] = await Promise.all([
    getTranslations("jelajah.sektor"),
    getTranslations("jelajah.umum"),
    getTranslations("jelajah.peta"),
    getKetSektor(locale),
    getDasar(),
    getSektorUrut(),
  ]);
  const nama = (x: { nameId: string; nameEn: string }) => (locale === "en" ? x.nameEn : x.nameId);
  const dinas = [...new Map(sektor.map((s) => [s.agency.id, s.agency])).values()];

  const panggung = urut.map((s) => {
    const r = ringkas(s.peluang.map(baris));
    const angka =
      r && tulisRingkasan(r, locale, (rentang) => tu("rentangTahun", { rentang }));
    return {
      slug: s.slug,
      nama: nama(s),
      ikon: s.icon,
      nilai: formatRupiahPendek(s.total, locale),
      total: pecahRupiah(s.total, locale),
      fakta: [
        { nama: tu("peluang"), nilai: formatNumber(s.peluang.length, locale) },
        ...(angka
          ? [
              { nama: tu("modal"), nilai: angka.modal },
              { nama: tu("roi"), nilai: angka.roi },
              { nama: tu("balikModal"), nilai: angka.balikModal },
              ...(angka.pekerja ? [{ nama: tu("pekerja"), nilai: angka.pekerja }] : []),
            ]
          : []),
      ],
      kecamatan: perKecamatan(s.peluang).map((k) => ({
        ...k,
        teks: tu("jumlah", { n: k.jumlah }),
      })),
    };
  });

  const kepala = (
    <>
      <h1>{t("judul")}</h1>
      <p className="pengantar">{t("pengantar")}</p>
    </>
  );

  return (
    <div className="halaman">
      {panggung.length > 0 ? (
        <PanggungSektor sektor={panggung} labelPeta={tp("label")}>
          {kepala}
        </PanggungSektor>
      ) : (
        <div className="bagian">{kepala}</div>
      )}

      <section className="bagian bagian-muda" aria-labelledby="dinas-judul">
        <h2 id="dinas-judul">{t("dinas")}</h2>
        <p className="pengantar">{t("dinasKet")}</p>
        <ul className="daftar-dinas">
          {dinas.map((d) => (
            <li key={d.id}>
              <div>
                <h3>{nama(d)}</h3>
                <KontakDinas email={d.email} telepon={d.phone} />
              </div>
              <ul>
                {sektor
                  .filter((s) => s.agencyId === d.id)
                  .map((s) => (
                    <li key={s.id}>
                      <Link href={`/sektor/${s.slug}`}>
                        <span className="kotak-ikon">
                          <SectorIcon name={s.icon} />
                        </span>
                        <span>
                          <b>{nama(s)}</b>
                          <small>{ketSektor(s)}</small>
                        </span>
                      </Link>
                    </li>
                  ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      <AjakanBiru
        judul={t("ajakan")}
        utama={{ href: "/rekomendasi", teks: t("rekomendasi") }}
        kedua={{ href: "/peluang", teks: t("semuaPeluang") }}
      />
    </div>
  );
}
