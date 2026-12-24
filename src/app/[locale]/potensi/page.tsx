import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TumbuhSaatTampak } from "@/components/home/tumbuh-saat-tampak";
import { AjakanBiru } from "@/components/jelajah/ajakan-biru";
import { KetSel } from "@/components/jelajah/ket-sel";
import { PanggungWilayah } from "@/components/jelajah/panggung-wilayah";
import { AngkaBesar } from "@/components/site/angka-besar";
import { SectorIcon } from "@/components/site/sector-icon";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getDasar, getKetSektor, getSektorUrut, totalNilai } from "@/lib/data/jelajah";
import { formatNumber, formatRupiahPendek, pecahRupiah } from "@/lib/format";
import { perWilayah } from "@/lib/peta/wilayah";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/potensi">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "jelajah.potensi" });
  return { title: t("judul"), description: t("pengantar") };
}

export default async function PotensiPage({ params }: PageProps<"/[locale]/potensi">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const [t, tu, tw, tp, ketSektor, { terbit, sektor, kecamatan }, sektorUrut] = await Promise.all([
    getTranslations("jelajah.potensi"),
    getTranslations("jelajah.umum"),
    getTranslations("jelajah.wilayah"),
    getTranslations("jelajah.peta"),
    getKetSektor(locale),
    getDasar(),
    getSektorUrut(),
  ]);

  const en = locale === "en";
  const namaSektor = (s: { nameId: string; nameEn: string }) => (en ? s.nameEn : s.nameId);
  const rupiah = (n: bigint) => formatRupiahPendek(n, locale);
  const total = totalNilai(terbit);
  const terbesar = Number(sektorUrut[0]?.total ?? 0) || 1;
  const jumlahDi = (slug: string) => terbit.filter((o) => o.district.slug === slug).length;

  const wilayah = perWilayah(kecamatan, (k) => k.slug).map(({ kunci, isi }) => {
    const peluang = terbit.filter((o) => isi.some((k) => k.id === o.districtId));
    return {
      kunci: kunci ?? ("lainnya" as const),
      ket: kunci ? t(`wilayah.${kunci}`) : null,
      kecamatan: isi,
      peluang,
      nilai: totalNilai(peluang),
      sektor: sektor
        .map((s) => ({ ...s, jumlah: peluang.filter((o) => o.sectorId === s.id).length }))
        .filter((s) => s.jumlah > 0)
        .sort((a, b) => b.jumlah - a.jumlah),
    };
  });

  const statistik = [
    [t("terbuka"), terbit.length],
    [t("kecamatan"), kecamatan.length],
    [t("sektor"), sektor.length],
  ] as const;

  return (
    <div className="halaman">
      <PanggungWilayah
        labelPeta={tp("label")}
        labelPilih={t("pilihWilayah")}
        keterangan={Object.fromEntries(
          kecamatan.map((k) => [k.slug, tu("jumlah", { n: jumlahDi(k.slug) })]),
        )}
        wilayah={[
          { kunci: "", teks: t("semua"), kecamatan: [] },
          ...wilayah.map((w) => ({
            kunci: w.kunci,
            teks: w.kunci === "kota" ? t("kotaPendek") : tw(w.kunci),
            kecamatan: w.kecamatan.map((k) => k.slug),
          })),
        ]}
      >
        <section className="wilayah wilayah-awal" data-wilayah="">
          <h1>{t("judul")}</h1>
          <p className="pengantar">{t("pengantar")}</p>
          <div className="nilai-utama">
            <p>{tu("total")}</p>
            <AngkaBesar nilai={pecahRupiah(total, locale)} langsung />
          </div>
          <dl className="fakta fakta-besar">
            {statistik.map(([nama, n]) => (
              <div key={nama}>
                <dt>{nama}</dt>
                <dd>{formatNumber(n, locale)}</dd>
              </div>
            ))}
          </dl>
          <p className="ket-kecil">{t("fiktif")}</p>
        </section>

        {wilayah.map((w) => (
          <section
            key={w.kunci}
            id={`wilayah-${w.kunci}`}
            className="wilayah"
            data-wilayah={w.kunci}
            aria-labelledby={`wilayah-${w.kunci}-judul`}
          >
            <h2 id={`wilayah-${w.kunci}-judul`}>{tw(w.kunci)}</h2>
            {w.ket ? <p className="pengantar">{w.ket}</p> : null}
            <div className="nilai-utama nilai-sedang">
              <AngkaBesar nilai={pecahRupiah(w.nilai, locale)} />
              <p>
                {t("porsi", {
                  n: w.peluang.length,
                  persen: total ? Math.round((Number(w.nilai) / Number(total)) * 100) : 0,
                })}
              </p>
            </div>
            <ul className="wilayah-kecamatan">
              {w.kecamatan.map((k) => {
                const di = w.peluang.filter((o) => o.districtId === k.id);
                return (
                  <li key={k.id}>
                    <Link
                      href={{ pathname: "/peluang", query: { kecamatan: k.slug, tampilan: "peta" } }}
                      data-kec={k.slug}
                    >
                      <b>{k.name}</b>
                      <span>{tu("jumlah", { n: di.length })}</span>
                      <strong>{rupiah(totalNilai(di))}</strong>
                    </Link>
                  </li>
                );
              })}
            </ul>
            {w.sektor.length > 0 ? (
              <>
                <h3 className="sr-only">{t("sektorDiSini")}</h3>
                <ul className="wilayah-sektor">
                  {w.sektor.map((s) => (
                    <li key={s.id}>
                      <SectorIcon name={s.icon} />
                      {namaSektor(s)} <b>{s.jumlah}</b>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </section>
        ))}
      </PanggungWilayah>

      <section className="bagian bagian-muda" aria-labelledby="sebaran-judul">
        <h2 id="sebaran-judul">{t("sebaran")}</h2>
        <p className="pengantar">{t("sebaranKet")}</p>
        <KetSel
          awal={
            <>
              <span className="hanya-mouse">{t("tunjuk")}</span>
              <span className="hanya-sentuh">{t("ketuk")}</span>
            </>
          }
        >
          <table className="sebaran" aria-labelledby="sebaran-judul">
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">{t("kecamatan")}</span>
                </th>
                {sektor.map((s) => (
                  <th key={s.id} scope="col">
                    <Link href={`/sektor/${s.slug}`} aria-label={namaSektor(s)}>
                      <SectorIcon name={s.icon} />
                      <span>{namaSektor(s)}</span>
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            {wilayah.map((w) => (
              <tbody key={w.kunci}>
                {w.kecamatan.map((k) => (
                  <tr key={k.id}>
                    <th scope="row">{k.name}</th>
                    {sektor.map((s) => {
                      const isi = terbit.filter((o) => o.districtId === k.id && o.sectorId === s.id);
                      const judul = isi.map((o) => (en ? o.titleEn : o.titleId)).join("; ");
                      const ket = `${k.name}, ${namaSektor(s)}: ${judul || t("belumAda")}`;
                      return (
                        <td key={s.id} data-ket={ket} data-banyak={Math.min(isi.length, 3)}>
                          {isi.length > 0 ? (
                            <Link
                              href={{
                                pathname: "/peluang",
                                query: { sektor: s.slug, kecamatan: k.slug },
                              }}
                              aria-label={t("sel", {
                                sektor: namaSektor(s),
                                kecamatan: k.name,
                                n: isi.length,
                              })}
                            >
                              {isi.length}
                            </Link>
                          ) : (
                            <span>
                              <span className="sr-only">0</span>
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </KetSel>
      </section>

      <section className="bagian" aria-labelledby="prioritas-judul">
        <h2 id="prioritas-judul">{t("prioritas")}</h2>
        <TumbuhSaatTampak className="prioritas" sebagai="ul">
          {sektorUrut.map((s) => (
            <li
              key={s.id}
              style={{ "--p": (Number(s.total) / terbesar).toFixed(3) } as React.CSSProperties}
            >
              <Link href={`/sektor/${s.slug}`}>
                <span className="kotak-ikon">
                  <SectorIcon name={s.icon} />
                </span>
                <b>{namaSektor(s)}</b>
                <span className="prioritas-ket">
                  {ketSektor(s)}
                </span>
                <span className="prioritas-nilai">
                  <strong>{rupiah(s.total)}</strong>
                  {tu("jumlah", { n: s.peluang.length })}
                </span>
              </Link>
            </li>
          ))}
        </TumbuhSaatTampak>
      </section>

      <AjakanBiru
        judul={t("ajakan")}
        utama={{ href: "/peluang", teks: t("lihatPeluang") }}
        kedua={{ href: "/rekomendasi", teks: t("rekomendasi") }}
      />
    </div>
  );
}
