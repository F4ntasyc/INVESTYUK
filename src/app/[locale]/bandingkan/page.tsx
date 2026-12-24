import { X } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  JudulBanding,
  KotakPemilih,
  PilihanTersimpan,
  RuangPemilih,
  TombolTambah,
} from "@/components/keputusan/pemilih-banding";
import { PetaPin } from "@/components/keputusan/peta-pin";
import { SalinTautan } from "@/components/keputusan/salin-tautan";
import { TautanBanding } from "@/components/keputusan/tautan-banding";
import { isSvg } from "@/components/site/container";
import { KeteranganFoto } from "@/components/site/kartu-peluang";
import { SectorIcon } from "@/components/site/sector-icon";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import {
  bacaIds,
  getBanding,
  getContohBanding,
  getPilihanAwal,
  MAKS_BANDING,
} from "@/lib/data/banding";
import { getLetakPin } from "@/lib/data/jelajah";
import { formatList, formatNumber } from "@/lib/format";
import { tandaUnggul, unggulSendiri, type AspekUnggul } from "@/lib/keputusan/unggul";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/bandingkan">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "keputusan.banding" });
  return { title: t("judul") };
}

export default async function BandingkanPage({
  params,
  searchParams,
}: PageProps<"/[locale]/bandingkan">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const diminta = bacaIds((await searchParams).ids);
  const [t, tc, peluang, letak] = await Promise.all([
    getTranslations("keputusan.banding"),
    getTranslations("keputusan.umum"),
    getBanding(locale, diminta),
    getLetakPin(),
  ]);
  const ids = peluang.map((o) => o.id);
  const penuh = peluang.length >= MAKS_BANDING;
  const [contoh, awal] = await Promise.all([
    ids.length ? [] : getContohBanding(locale),
    penuh ? [] : getPilihanAwal(locale, ids, 40),
  ]);

  const angka = (n: number) => formatNumber(n, locale);
  const tulis: Record<AspekUnggul, (n: number) => string> = {
    roi: (n) => `${angka(n)}%`,
    balikModal: (n) => tc("tahun", { n: angka(n) }),
    pekerja: (n) => tc("orang", { n: angka(n) }),
  };
  const nilaiUnggul = peluang.map((o) => ({
    roi: o.estRoiPercent,
    balikModal: o.paybackYears,
    pekerja: o.pekerja,
  }));
  const tanda = tandaUnggul(nilaiUnggul);
  const ringkas = unggulSendiri(tanda).map(({ indeks, aspek }) => ({
    judul: peluang[indeks].title,
    kalimat: formatList(
      aspek.map((a) => t(`unggul.${a}`, { nilai: tulis[a](nilaiUnggul[indeks][a] ?? 0) })),
      locale,
    ),
  }));

  // Baris angka: garisnya sebanding dengan nilai terbesar di antara pilihan ini.
  const barisAngka: {
    kunci: "nilai" | "luas" | AspekUnggul;
    nilai: (number | null)[];
    teks: (string | null)[];
  }[] = [
    {
      kunci: "nilai",
      nilai: peluang.map((o) => o.nilai),
      teks: peluang.map((o) => o.valueShort),
    },
    ...(["roi", "balikModal", "pekerja"] as const).map((a) => {
      const nilai = nilaiUnggul.map((o) => o[a]);
      return { kunci: a, nilai, teks: nilai.map((n) => (n === null ? null : tulis[a](n))) };
    }),
    {
      kunci: "luas",
      nilai: peluang.map((o) => o.luas),
      teks: peluang.map((o) => (o.luas === null ? null : tc("hektare", { n: angka(o.luas) }))),
    },
  ];
  const barisTeks: { kunci: "sektor" | "kelompok" | "dokumen" | "dinas"; isi: React.ReactNode[] }[] =
    [
      {
        kunci: "sektor",
        isi: peluang.map((o) => (
          <span key={o.id}>
            <SectorIcon name={o.sectorIcon} aria-hidden />
            {o.sectorName}
          </span>
        )),
      },
      // Kelompok baru ada setelah pengelompokan dijalankan admin.
      ...(peluang.some((o) => o.clusterLabel)
        ? [
            {
              kunci: "kelompok" as const,
              isi: peluang.map((o) => o.clusterLabel ?? t("belumKelompok")),
            },
          ]
        : []),
      { kunci: "dokumen", isi: peluang.map((o) => t("jumlahDokumen", { n: o.dokumen })) },
      { kunci: "dinas", isi: peluang.map((o) => o.dinas ?? tc("belumAda")) },
    ];
  // Kolom "Tambah peluang" hanya berisi sesuatu di baris foto.
  const kolomKosong = penuh ? null : <td role="cell" className="banding-sisa" />;

  const pin = peluang.flatMap((o, i) => {
    const titik = letak.get(o.slug);
    return titik ? [{ kunci: o.id, titik, isi: <b>{i + 1}</b> }] : [];
  });

  const kosong = (
    <section className="banding-kosong" aria-labelledby="kosong">
      <h2 id="kosong">{t("kosong")}</h2>
      <p>{t("kosongKet")}</p>
      <ul>
        {contoh.map((c) => (
          <li key={c.kunci}>
            <TautanBanding ids={c.isi.map((o) => o.id)} scroll={false}>
              <span className="banding-tiga">
                {c.isi.map((o) => (
                  <span key={o.id}>
                    <Image
                      src={o.imageSrc}
                      alt=""
                      fill
                      sizes="(width >= 900px) 11vw, 30vw"
                      unoptimized={isSvg(o.imageSrc)}
                    />
                  </span>
                ))}
              </span>
              <b>{t(c.kunci)}</b>
              <small>{c.isi.map((o) => o.title).join(", ")}</small>
            </TautanBanding>
          </li>
        ))}
      </ul>
      <KeteranganFoto />
      <h3 className="perlu-js">{t("sendiri")}</h3>
      <KotakPemilih ids={[]} awal={awal} tetap />
    </section>
  );

  return (
    <div className="halaman banding">
      <header className="banding-kepala">
        <div>
          <JudulBanding kunci={ids.join()}>{t("judul")}</JudulBanding>
          <p className="pengantar">{t("pengantar")}</p>
        </div>
        {peluang.length > 1 ? <SalinTautan className="tombol-kotak" /> : null}
      </header>
      <p role="status" className="sr-only">
        {peluang.length ? t("status", { n: peluang.length }) : ""}
      </p>

      <div className="banding-isi">
        {peluang.length === 0 ? (
          diminta.length ? (
            kosong
          ) : (
            <PilihanTersimpan>{kosong}</PilihanTersimpan>
          )
        ) : (
          <RuangPemilih key={ids.join()}>
            {ringkas.length > 0 ? (
              <div className="banding-ringkas">
                {ringkas.map((r) => (
                  <p key={r.judul}>
                    <b>{r.judul}</b> {r.kalimat}.
                  </p>
                ))}
              </div>
            ) : null}
            {penuh ? null : <KotakPemilih ids={ids} awal={awal} />}

            {/* Di HP tabelnya disusun ulang dengan grid, yang menghapus peran bawaan elemen
                tabel di pembaca layar; karena itu perannya ditulis lagi. */}
            <table
              role="table"
              className="banding-tabel"
              style={{ "--kolom": penuh ? 3 : peluang.length + 1 } as React.CSSProperties}
            >
              <caption className="sr-only">{t("tabel")}</caption>
              <thead role="rowgroup">
                <tr role="row" className="banding-foto">
                  <td role="cell" />
                  {peluang.map((o) => (
                    <td role="cell" key={o.id}>
                      <Link href={`/peluang/${o.slug}`} tabIndex={-1} aria-hidden="true">
                        <Image
                          src={o.imageSrc}
                          alt=""
                          fill
                          loading="eager"
                          sizes="(width >= 900px) 28vw, 45vw"
                          unoptimized={isSvg(o.imageSrc)}
                        />
                      </Link>
                    </td>
                  ))}
                  {penuh ? null : (
                    <td role="cell">
                      <TombolTambah />
                    </td>
                  )}
                </tr>
                <tr role="row" className="banding-nama">
                  <td role="cell">
                    <span className="sr-only">{t("aspek")}</span>
                  </td>
                  {peluang.map((o) => (
                    <th role="columnheader" scope="col" key={o.id}>
                      <Link href={`/peluang/${o.slug}`}>{o.title}</Link>
                      <small>{o.districtName}</small>
                      <TautanBanding
                        className="banding-hapus"
                        ids={ids.filter((id) => id !== o.id)}
                        replace
                        scroll={false}
                        aria-label={t("hapus", { judul: o.title })}
                      >
                        <X aria-hidden />
                      </TautanBanding>
                    </th>
                  ))}
                  {kolomKosong}
                </tr>
              </thead>
              <tbody role="rowgroup">
                {barisAngka.map(({ kunci, nilai, teks }) => {
                  const terbesar = Math.max(...nilai.map((n) => n ?? 0));
                  return (
                    <tr role="row" key={kunci} className={kunci === "nilai" ? "banding-utama" : undefined}>
                      <th role="rowheader" scope="row">
                        {t(kunci)}
                      </th>
                      {peluang.map((o, i) => (
                        <td role="cell" key={o.id}>
                          <strong data-kosong={teks[i] === null ? "" : undefined}>
                            {teks[i] ?? tc("belumAda")}
                          </strong>
                          <i
                            className="banding-garis"
                            aria-hidden="true"
                            style={
                              {
                                "--p": terbesar ? (nilai[i] ?? 0) / terbesar : 0,
                                "--i": i,
                              } as React.CSSProperties
                            }
                          />
                          {kunci !== "nilai" && kunci !== "luas" && tanda[kunci][i] ? (
                            <span className="banding-tanda">{t(`tanda.${kunci}`)}</span>
                          ) : null}
                        </td>
                      ))}
                      {kolomKosong}
                    </tr>
                  );
                })}
                {barisTeks.map(({ kunci, isi }) => (
                  <tr role="row" key={kunci} className="banding-teks">
                    <th role="rowheader" scope="row">
                      {t(kunci)}
                    </th>
                    {peluang.map((o, i) => (
                      <td role="cell" key={o.id}>
                        {isi[i]}
                      </td>
                    ))}
                    {kolomKosong}
                  </tr>
                ))}
                <tr role="row" className="banding-aksi">
                  <td role="cell" />
                  {peluang.map((o) => (
                    <td role="cell" key={o.id}>
                      <Link
                        className="tombol"
                        href={{ pathname: "/inquiry", query: { peluang: o.slug } }}
                      >
                        {tc("inquiry")}
                        <span className="sr-only"> {o.title}</span>
                      </Link>
                      <Link className="tautan" href={`/peluang/${o.slug}`}>
                        {t("lihatDetail")}
                        <span className="sr-only"> {o.title}</span>
                      </Link>
                    </td>
                  ))}
                  {kolomKosong}
                </tr>
              </tbody>
            </table>
            <p className="ket-kecil">{tc("estimasi")}</p>
            <KeteranganFoto />

            <section className="banding-lokasi" aria-labelledby="lokasi">
              <h2 id="lokasi">{t("lokasi")}</h2>
              {pin.length > 0 ? (
                <PetaPin
                  label={t("petaLabel")}
                  fokus={[...new Set(peluang.map((o) => o.districtSlug))]}
                  pin={pin}
                  hindariNama
                />
              ) : null}
              <ol>
                {peluang.map((o) => (
                  <li key={o.id}>
                    <b>{o.title}</b>
                    {o.alamat ?? o.districtName}
                  </li>
                ))}
              </ol>
              <p className="ket-kecil">{tc("petaFiktif")}</p>
            </section>
          </RuangPemilih>
        )}
      </div>
    </div>
  );
}
