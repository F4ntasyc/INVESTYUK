import { Boxes, MapPin } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MarkdownView } from "@/components/content/markdown-view";
import { TumbuhSaatTampak } from "@/components/home/tumbuh-saat-tampak";
import { KontakDinas } from "@/components/jelajah/kontak-dinas";
import { BatangBawah } from "@/components/keputusan/batang-bawah";
import { DaftarSyarat, JumlahSiap } from "@/components/keputusan/daftar-syarat";
import { GaleriFoto } from "@/components/keputusan/galeri-foto";
import { PetaPin } from "@/components/keputusan/peta-pin";
import { CompareBar } from "@/components/listing/compare-bar";
import { AngkaBesar } from "@/components/site/angka-besar";
import { CompareButton } from "@/components/site/compare-button";
import { KartuPeluang, KeteranganFoto } from "@/components/site/kartu-peluang";
import { SaveButton } from "@/components/site/save-button";
import { SectorIcon } from "@/components/site/sector-icon";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getStatusSimpan } from "@/lib/data/beranda";
import { getOpportunityDetail } from "@/lib/data/content";
import { getDasar, getLetakPin } from "@/lib/data/jelajah";
import {
  formatJutaTepat,
  formatNumber,
  formatRupiah,
  formatRupiahPendek,
  namaKelompokSaja,
  pecahRupiah,
} from "@/lib/format";
import { buatSkala, posisi } from "@/lib/keputusan/posisi";
import { saringUraian } from "@/lib/keputusan/uraian";
import { pelabuhanTerdekat } from "@/lib/peta/pin";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/peluang/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const detail = await getOpportunityDetail(locale, slug);
  if (!detail) return {};
  return { title: detail.title, description: detail.summary };
}

const UKURAN = ["nilai", "roi", "balikModal", "pekerja"] as const;
type Ukuran = (typeof UKURAN)[number];

export default async function PeluangDetailPage({
  params,
}: PageProps<"/[locale]/peluang/[slug]">) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const [detail, t, tc, tb, tk, tp, { terbit }, letak] = await Promise.all([
    getOpportunityDetail(locale, slug),
    getTranslations("keputusan.detail"),
    getTranslations("keputusan.umum"),
    getTranslations("content.breadcrumb"),
    getTranslations("peluang.card"),
    getTranslations("jelajah.peta"),
    getDasar(),
    getLetakPin(),
  ]);
  if (!detail) notFound();
  const { masuk, tersimpan } = await getStatusSimpan([
    detail.id,
    ...detail.similar.map((o) => o.id),
  ]);

  const angka = (n: number) => formatNumber(n, locale);
  const tulis: Record<Ukuran, (n: number) => string> = {
    nilai: (n) => formatRupiahPendek(BigInt(n), locale),
    roi: (n) => `${angka(n)}%`,
    balikModal: (n) => tc("tahun", { n: angka(n) }),
    pekerja: (n) => tc("orang", { n: angka(n) }),
  };

  const nilaiPendek = formatRupiahPendek(detail.investmentValue, locale);
  const pendekTepat =
    formatJutaTepat(Number(detail.investmentValue) / 1e6, locale) === nilaiPendek;
  const fakta = [
    [t("ukuran.roi"), tulis.roi(detail.estRoiPercent)],
    [t("ukuran.balikModal"), tulis.balikModal(detail.paybackYears)],
    [
      t("luas"),
      detail.landAreaHa === null
        ? tc("belumAda")
        : tc("hektare", { n: angka(detail.landAreaHa) }),
    ],
    [
      t("ukuran.pekerja"),
      detail.jobsEstimate === null ? tc("belumAda") : tulis.pekerja(detail.jobsEstimate),
    ],
  ];

  // Letak peluang ini di antara semua peluang terbit, untuk empat ukuran.
  const semua = terbit.map((o) => ({
    id: o.id,
    sama: o.sector.slug === detail.sector.slug,
    nilai: Number(o.investmentValue),
    roi: Number(o.estRoiPercent),
    balikModal: Number(o.paybackYears),
    pekerja: o.jobsEstimate,
  }));
  const perbandingan = UKURAN.map((ukuran) => {
    const punya = semua.flatMap((o) => {
      const n = o[ukuran];
      // Balik modal dibalik supaya yang tercepat berada paling kanan.
      return n === null ? [] : [{ ...o, n, urut: ukuran === "balikModal" ? -n : n }];
    });
    const ini = punya.find((o) => o.id === detail.id);
    if (!ini) return { ukuran, isi: null };
    const lain = punya.filter((o) => o !== ini);
    const p = posisi(
      ini.urut,
      lain.map((o) => o.urut),
    );
    const letakGaris = buatSkala(
      punya.map((o) => o.urut),
      ukuran === "nilai" || ukuran === "pekerja",
    );
    const urut = punya.toSorted((a, b) => a.urut - b.urut);
    return {
      ukuran,
      isi: {
        nilai: tulis[ukuran](ini.n),
        // Null bila peluang lain belum punya data untuk ukuran ini.
        kalimat: p && t(`posisi.${ukuran}.${p.jenis}`, { n: "n" in p ? p.n : 0 }),
        ini: letakGaris(ini.urut),
        lain: lain.map((o) => ({ id: o.id, sama: o.sama, letak: letakGaris(o.urut) })),
        ujung: [tulis[ukuran](urut[0].n), tulis[ukuran](urut.at(-1)!.n)],
        tanpaData: semua.length - punya.length,
      },
    };
  });

  const uraian = saringUraian(detail.description);
  const alamat = detail.address ?? detail.district.name;
  const pin = letak.get(detail.slug);
  const pelabuhan = pelabuhanTerdekat(detail.district.slug);
  const adaTetangga = terbit.some(
    (o) => o.id !== detail.id && o.district.slug === detail.district.slug,
  );
  const syarat = detail.requirements.map((r) => ({
    kunci: `${detail.slug}:${r.id}`,
    teks: r.text,
  }));
  const keInquiry = { pathname: "/inquiry", query: { peluang: detail.slug } };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Project",
    name: detail.title,
    description: detail.summary,
    areaServed: `${detail.district.name}, Kabupaten ABC`,
    category: detail.sector.name,
  };

  return (
    <div className="halaman detail-peluang">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <header className="detail-atas">
        <nav aria-label="Breadcrumb" className="remah">
          <Link href="/">{tb("home")}</Link>
          <span aria-hidden>/</span>
          <Link href="/peluang">{tb("opportunities")}</Link>
          <span aria-hidden>/</span>
          <span aria-current="page">{detail.title}</span>
        </nav>
        <h1>{detail.title}</h1>
        <div className="detail-tanda">
          <Link href={`/sektor/${detail.sector.slug}`}>
            <SectorIcon name={detail.sector.icon} aria-hidden />
            {detail.sector.name}
          </Link>
          {detail.cluster ? (
            <Link href={{ pathname: "/peluang", query: { kelompok: detail.cluster.id } }}>
              <Boxes aria-hidden />
              {tk("cluster", { name: namaKelompokSaja(detail.cluster.label) })}
            </Link>
          ) : null}
          <span>
            <MapPin aria-hidden />
            {alamat}
          </span>
        </div>
      </header>

      <div className="detail-badan">
        <div className="detail-galeri">
          <GaleriFoto foto={detail.images} />
          <KeteranganFoto />
        </div>

        <aside className="detail-panel" aria-label={t("ringkasan")}>
          <p>{t("ukuran.nilai")}</p>
          <AngkaBesar nilai={pecahRupiah(detail.investmentValue, locale)} langsung />
          {pendekTepat ? null : (
            <p className="detail-tepat">{formatRupiah(detail.investmentValue, locale)}</p>
          )}
          <dl>
            {fakta.map(([nama, nilai]) => (
              <div key={nama}>
                <dt>{nama}</dt>
                <dd>{nilai}</dd>
              </div>
            ))}
          </dl>
          <Link id="ajukan" className="tombol" href={keInquiry}>
            {tc("inquiry")}
          </Link>
          <div className="detail-aksi">
            <SaveButton
              opportunityId={detail.id}
              initialSaved={tersimpan.has(detail.id)}
              isLoggedIn={masuk}
              varian="kotak"
            />
            <CompareButton id={detail.id} varian="kotak" />
          </div>
          <p className="ket-kecil">{tc("estimasi")}</p>
        </aside>

        <div className="detail-isi">
          <section aria-labelledby="tentang">
            <h2 id="tentang">{t("tentang")}</h2>
            <p className="detail-ringkas">{detail.summary}</p>
            {uraian ? <MarkdownView content={uraian} /> : null}
          </section>

          {terbit.length > 1 ? (
            <section aria-labelledby="banding">
              <h2 id="banding">{t("banding", { n: terbit.length - 1 })}</h2>
              <p className="posisi-ket" aria-hidden="true">
                <span>
                  <b />
                  {t("ini")}
                </span>
                <span>
                  <i data-sama="" />
                  {t("sektorSama")}
                </span>
                <span>
                  <i />
                  {t("sektorLain")}
                </span>
              </p>
              <TumbuhSaatTampak className="posisi" sebagai="ul">
                {perbandingan.map(({ ukuran, isi }) => (
                  <li key={ukuran}>
                    <div>
                      <h3>{t(`ukuran.${ukuran}`)}</h3>
                      <strong>{isi?.nilai ?? tc("belumAda")}</strong>
                      {isi?.kalimat ? <p>{isi.kalimat}</p> : null}
                      {isi?.tanpaData ? (
                        <p className="posisi-tanpa">{t("tanpaData", { n: isi.tanpaData })}</p>
                      ) : null}
                    </div>
                    {isi ? (
                      <div aria-hidden="true">
                        <div className="posisi-garis">
                          {isi.lain.map((o) => (
                            <i
                              key={o.id}
                              data-sama={o.sama ? "" : undefined}
                              style={{ left: `${o.letak}%` }}
                            />
                          ))}
                          <b style={{ "--letak": isi.ini } as React.CSSProperties} />
                        </div>
                        <p className="posisi-ujung">
                          <span>{isi.ujung[0]}</span>
                          <span>{isi.ujung[1]}</span>
                        </p>
                      </div>
                    ) : null}
                  </li>
                ))}
              </TumbuhSaatTampak>
            </section>
          ) : null}

          {syarat.length > 0 ? (
            <section aria-labelledby="syarat">
              <div className="syarat-kepala">
                <h2 id="syarat">{t("syarat")}</h2>
                <JumlahSiap kunci={syarat.map((s) => s.kunci)} />
              </div>
              <p className="perlu-js">{t("syaratKet")}</p>
              <DaftarSyarat syarat={syarat} />
              <Link className="tautan" href="/prosedur">
                {t("alur")}
              </Link>
            </section>
          ) : null}

          <section aria-labelledby="lokasi">
            <h2 id="lokasi">{t("lokasi")}</h2>
            <p>
              {alamat}
              {pelabuhan ? <>. {t("pelabuhan", { nama: pelabuhan.nama })}</> : null}
            </p>
            {pin ? (
              <PetaPin
                label={tp("lokasi", { kecamatan: detail.district.name })}
                fokus={[detail.district.slug]}
                pelabuhan={pelabuhan?.nama ?? null}
                pin={[
                  { kunci: detail.id, titik: pin, isi: <SectorIcon name={detail.sector.icon} /> },
                ]}
              />
            ) : null}
            <div className="lokasi-kaki">
              {adaTetangga ? (
                <Link
                  className="tautan"
                  href={{
                    pathname: "/peluang",
                    query: { tampilan: "peta", kecamatan: detail.district.slug },
                  }}
                >
                  {t("lainDi", { kecamatan: detail.district.name })}
                </Link>
              ) : null}
              <span>{tc("petaFiktif")}</span>
            </div>
          </section>

          <section aria-labelledby="dinas">
            <h2 id="dinas">{t("dinas")}</h2>
            <p className="detail-nama-dinas">{detail.agency.name}</p>
            <KontakDinas email={detail.agency.email} telepon={detail.agency.phone} />
          </section>
        </div>
      </div>

      {detail.similar.length > 0 ? (
        <section className="bagian bagian-muda serupa" aria-labelledby="serupa">
          <div className="bagian-judul">
            <h2 id="serupa">{t("serupa")}</h2>
            <Link
              className="tautan"
              href={{ pathname: "/peluang", query: { sektor: detail.sector.slug } }}
            >
              {t("semuaSektor", { sektor: detail.sector.name })}
            </Link>
          </div>
          <ul className="daftar-kartu">
            {detail.similar.map((o) => (
              <li key={o.id}>
                <KartuPeluang
                  peluang={o}
                  sizes="(width >= 900px) 30vw, 78vw"
                  masuk={masuk}
                  tersimpan={tersimpan.has(o.id)}
                />
              </li>
            ))}
          </ul>
          <KeteranganFoto />
        </section>
      ) : null}

      <BatangBawah setelah="ajukan">
        <p>
          <span>{t("ukuran.nilai")}</span>
          <b>{nilaiPendek}</b>
        </p>
        <Link className="tombol" href={keInquiry}>
          {tc("inquiry")}
        </Link>
      </BatangBawah>
      <CompareBar />
    </div>
  );
}
