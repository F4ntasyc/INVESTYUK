import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { HasilRekomendasi } from "@/components/keputusan/hasil-rekomendasi";
import { PanggungRekomendasi } from "@/components/keputusan/panggung-rekomendasi";
import { SalinTautan } from "@/components/keputusan/salin-tautan";
import { TautanBanding } from "@/components/keputusan/tautan-banding";
import { CompareBar } from "@/components/listing/compare-bar";
import { KeteranganFoto } from "@/components/site/kartu-peluang";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getStatusSimpan } from "@/lib/data/beranda";
import { getDasar } from "@/lib/data/jelajah";
import { recommendOpportunities } from "@/lib/data/opportunities";
import { bobotUntuk } from "@/lib/keputusan/bobot";
import {
  bacaPilihan,
  PILIHAN_KOSONG,
  tanpaPilihan,
  type PilihanRek,
} from "@/lib/keputusan/rekomendasi";
import { WILAYAH } from "@/lib/peta/wilayah";
import { poinKriteria } from "@/lib/recommend/poin";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/rekomendasi">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "keputusan.rekomendasi" });
  return { title: t("judul") };
}

export default async function RekomendasiPage({
  params,
  searchParams,
}: PageProps<"/[locale]/rekomendasi">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const [sp, { terbit, sektor, kecamatan }, t, tc, tk] = await Promise.all([
    searchParams,
    getDasar(),
    getTranslations("keputusan.rekomendasi"),
    getTranslations("keputusan.umum"),
    getTranslations("beranda.rekomendasi.kriteria"),
  ]);
  const en = locale === "en";
  const slugSektor = sektor.map((s) => s.slug);
  const slugKecamatan = kecamatan.map((k) => k.slug);
  const pilihan = bacaPilihan(sp, slugSektor, slugKecamatan);
  const kosong = tanpaPilihan(pilihan);

  const hasil = await recommendOpportunities(locale, {
    sectors: pilihan.sektor,
    districts: pilihan.kecamatan,
    budget: pilihan.modal,
    priority: pilihan.prioritas,
    limit: 6,
  });
  const { masuk, tersimpan } = await getStatusSimpan(hasil.map((r) => r.card.id));
  const pekerja = new Map(terbit.map((o) => [o.id, o.jobsEstimate]));
  const teratas = hasil.at(0);

  const bobot = bobotUntuk(pilihan).map(({ kriteria, nilai }) => ({
    kriteria,
    nama: tk(kriteria),
    poin: nilai?.penuh ?? 0,
  }));

  const ada = (semua: string[], pilih: string[]) => pilih.filter((s) => semua.includes(s));
  const contoh: { teks: string; pilihan: PilihanRek }[] = [
    {
      teks: t("contohPayback"),
      pilihan: { ...PILIHAN_KOSONG, modal: "kecil", prioritas: "payback" },
    },
    {
      teks: t("contohPesisir"),
      pilihan: {
        sektor: ada(slugSektor, ["pariwisata", "perikanan"]),
        kecamatan: ada(
          slugKecamatan,
          WILAYAH.flatMap((w) => (w.kunci === "pesisir" ? w.kecamatan : [])),
        ),
      },
    },
    { teks: t("contohPekerja"), pilihan: { ...PILIHAN_KOSONG, modal: "besar", prioritas: "jobs" } },
  ];

  return (
    <div className="halaman rekomendasi">
      <PanggungRekomendasi
        pilihan={pilihan}
        aksi={getPathname({ href: "/rekomendasi", locale })}
        sektor={sektor.map((s) => ({
          slug: s.slug,
          nama: en ? s.nameEn : s.nameId,
          ikon: s.icon,
        }))}
        kecamatan={kecamatan.map((k) => ({ slug: k.slug, nama: k.name }))}
        contoh={contoh}
        hasil={hasil.map((r) => r.card.districtSlug)}
        skorTertinggi={
          kosong || !teratas ? t("kePeluang") : t("keHasil", { skor: teratas.scorePercent })
        }
        judulHasil={kosong ? t("belum") : t("teratas", { n: hasil.length, total: terbit.length })}
        aksiHasil={
          kosong || hasil.length === 0 ? null : (
            <div>
              <SalinTautan className="tautan" />
              {hasil.length > 1 ? (
                <TautanBanding
                  className="tautan"
                  ids={hasil.slice(0, 3).map((r) => r.card.id)}
                >
                  {t("tigaTeratas")}
                </TautanBanding>
              ) : null}
            </div>
          )
        }
        kepala={
          <>
            <h1>{t("judul")}</h1>
            <p className="pengantar">{t("pengantar")}</p>
            <div
              className="bobot"
              role="img"
              aria-label={`${t("bobot")}: ${bobot.map((b) => `${b.nama} ${b.poin}`).join(", ")}`}
              data-kosong={kosong ? "" : undefined}
            >
              {bobot.map((b) => (
                <div
                  key={b.kriteria}
                  data-nol={b.poin ? undefined : ""}
                  style={{ "--poin": b.poin } as React.CSSProperties}
                >
                  <b>{b.poin}</b>
                  <i />
                  <span>{b.nama}</span>
                </div>
              ))}
            </div>
            <p className="ket-kecil">{t("bobotKet")}</p>
          </>
        }
        keterangan={
          <>
            {hasil.length === 0 ? <p className="rekom-ket">{t("kosong")}</p> : null}
            <p className="sr-only" role="status">
              {kosong || !teratas
                ? ""
                : t("status", { skor: teratas.scorePercent, judul: teratas.card.title })}
            </p>
            <p className="ket-kecil">
              {t("catatan")} {tc("estimasi")} {t("petaFiktif")}
            </p>
            <KeteranganFoto />
          </>
        }
      >
        {hasil.map((r, i) => (
          <HasilRekomendasi
            key={r.card.id}
            peluang={r.card}
            peringkat={i + 1}
            skor={r.scorePercent}
            poin={poinKriteria(r.rincian, r.scorePercent)}
            tanda={r.tanda}
            fakta={r.fakta}
            alasan={r.reason}
            pekerja={pekerja.get(r.card.id) ?? null}
            masuk={masuk}
            tersimpan={tersimpan.has(r.card.id)}
          />
        ))}
      </PanggungRekomendasi>
      <CompareBar />
    </div>
  );
}
