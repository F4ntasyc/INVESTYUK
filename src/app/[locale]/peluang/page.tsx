import { ArrowLeft, ArrowRight, Search, Sparkles, X } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import { after, connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AjakanBiru } from "@/components/jelajah/ajakan-biru";
import { CompareBar } from "@/components/listing/compare-bar";
import { BatangFilter } from "@/components/peluang/batang-filter";
import { PetaPeluang } from "@/components/peluang/peta-peluang";
import { AngkaBesar } from "@/components/site/angka-besar";
import { KartuPeluang, KeteranganFoto } from "@/components/site/kartu-peluang";
import { getPathname, Link, redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getStatusSimpan } from "@/lib/data/beranda";
import {
  baris,
  getDasar,
  getLetakPin,
  getPengurai,
  perKecamatan,
  tulisRingkasan,
} from "@/lib/data/jelajah";
import {
  getRecommendOptions,
  queryOpportunities,
  type OpportunityCardData,
  type OpportunitySearchParams,
} from "@/lib/data/opportunities";
import { formatJutaTepat, formatNumber, formatRupiahPendek, namaKelompokSaja } from "@/lib/format";
import { bacaKueri, keParameter, urutanAwal, type Terdeteksi } from "@/lib/peluang/kueri";
import { gabungkan, jumlahPerPilihan, ringkas, saranKosong, type Saran } from "@/lib/peluang/saring";
import { cariKecamatan } from "@/lib/peta/kecamatan";
import { perWilayah } from "@/lib/peta/wilayah";
import { logSearch } from "@/lib/search/log";
import { keywordTokens } from "@/lib/search/relevance";

const PER_HALAMAN = 12;
/** Batas atas queryOpportunities. */
const PER_AMBIL = 48;

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/[locale]/peluang">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "jelajah.peluang" });
  return { title: t((await searchParams).tampilan === "peta" ? "judulPeta" : "judul") };
}

/** Jalankan `run` dan ukur durasinya (ms) untuk SearchLog. */
async function withDuration<T>(run: () => Promise<T>): Promise<[T, number]> {
  const start = performance.now();
  const value = await run();
  return [value, Math.round(performance.now() - start)];
}

export default async function PeluangPage({
  params,
  searchParams,
}: PageProps<"/[locale]/peluang">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const sp = await searchParams;
  const kueri = bacaKueri(sp);
  const { q, peta, abaikan, persis } = kueri;
  const halRaw = typeof sp.hal === "string" ? Number(sp.hal) : 1;
  const hal = Number.isInteger(halRaw) && halRaw > 0 && !peta ? halRaw : 1;

  // Id kelompok berganti setiap K-Means dijalankan: tautan lama dibuka tanpa filter kelompoknya.
  const janjiOpsi = getRecommendOptions(locale);
  const { kelompok } = kueri;
  if (kelompok !== undefined && !(await janjiOpsi).clusters.some((c) => c.id === kelompok)) {
    redirect({
      locale,
      href: { pathname: "/peluang", query: keParameter({ ...kueri, kelompok: undefined }) },
    });
  }

  const cari: OpportunitySearchParams = {
    q,
    sectors: kueri.sektor,
    districts: kueri.kecamatan,
    budget: kueri.modal,
    minJuta: kueri.min,
    maxJuta: kueri.maks,
    clusterId: kelompok,
    sort: kueri.urut ?? urutanAwal(q),
    page: hal,
    pageSize: peta ? PER_AMBIL : PER_HALAMAN,
    // Slug semua hasil, untuk ringkasan.
    includeMarkers: true,
    ignore: abaikan,
    exact: persis,
    semantic: true,
  };

  const [t, tu, tw, ta, tp, tb, dasar, opsi, urai, [hasil, lamaMs]] = await Promise.all([
    getTranslations("jelajah.peluang"),
    getTranslations("jelajah.umum"),
    getTranslations("jelajah.wilayah"),
    getTranslations("pencarianAi"),
    getTranslations("jelajah.peta"),
    getTranslations("beranda.hero"),
    getDasar(),
    janjiOpsi,
    getPengurai(q, persis),
    withDuration(() => queryOpportunities(locale, cari)),
  ]);

  // Catat pencarian (FR-AI-01) sesudah respons terkirim; tidak menghambat halaman.
  if (q && hal === 1) {
    after(() =>
      logSearch({
        queryText: q,
        // Kata ketikan asli dari token terkoreksi TIDAK disimpan (bisa memuat data
        // pribadi): teks token diganti hasil koreksinya, dan hanya "to" yang dicatat.
        parsedFilters: {
          detected: (hasil.search?.detected ?? []).map((d) =>
            d.corrected ? { ...d, text: d.corrected.to } : d,
          ),
          relaxed: hasil.search?.relaxed ?? false,
          corrected: hasil.search?.corrections?.length ?? 0,
          correctedTo: (hasil.search?.corrections ?? []).map((c) => c.to),
          nearby: hasil.nearby.length,
        },
        resultCount: hasil.total,
        method: hasil.method,
        locale,
        durationMs: lamaMs,
      }),
    );
  }

  const en = locale === "en";
  const { terbit, sektor, kecamatan } = dasar;
  const perId = new Map(terbit.map((o) => [o.id, o]));
  const cocok = hasil.markers.flatMap((m) => perId.get(m.id) ?? []);
  const ringkasan = ringkas(cocok.map(baris));
  const angka = (n: number) => formatNumber(n, locale);
  const tahun = (rentang: string) => tu("rentangTahun", { rentang });
  const fakta = ringkasan && tulisRingkasan(ringkasan, locale, tahun);

  // Filter yang dibaca dari kalimat dan masih berlaku.
  const terurai = urai(abaikan);
  const terdeteksi: Terdeteksi = {
    sektor: terurai?.sectors ?? [],
    kecamatan: terurai?.districts ?? [],
    min: terurai?.minJuta,
    maks: terurai?.maxJuta,
  };
  const semuaBaris = terbit.map(baris);
  const adaDekat = hasil.nearby.length > 0;
  /** Tidak ada hasil kata sama sekali, hanya hasil dekat. */
  const hanyaDekat = adaDekat && hasil.total === 0;
  const saringan = gabungkan(kueri, terurai);

  const namaSektor = new Map(opsi.sectors.map((s) => [s.value, s.label]));
  const namaKecamatan = new Map(opsi.districts.map((d) => [d.value, d.label]));
  const namaKelompok = new Map(opsi.clusters.map((c) => [c.id, namaKelompokSaja(c.label)]));
  const juta = (n: number) => formatJutaTepat(n, locale);

  // Tanda filter aktif. Yang terbaca dari kalimat (FR-AI-05) dihapus lewat "abaikan", dan
  // dilewati bila filter yang sama sudah dipilih langsung.
  type Tanda = { kunci: string; teks: string; ke: typeof kueri; terbaca?: boolean };
  const tanda: Tanda[] = [
    ...(q ? [{ kunci: "q", teks: `“${q}”`, ke: { ...kueri, q: "" } }] : []),
    ...kueri.sektor.map((s) => ({
      kunci: `s-${s}`,
      teks: namaSektor.get(s) ?? s,
      ke: { ...kueri, sektor: kueri.sektor.filter((x) => x !== s) },
    })),
    ...kueri.kecamatan.map((k) => ({
      kunci: `k-${k}`,
      teks: namaKecamatan.get(k) ?? k,
      ke: { ...kueri, kecamatan: kueri.kecamatan.filter((x) => x !== k) },
    })),
    ...(kueri.modal
      ? [{ kunci: "modal", teks: t(kueri.modal), ke: { ...kueri, modal: undefined } }]
      : []),
    ...(kueri.min !== undefined
      ? [{ kunci: "min", teks: `≥ ${juta(kueri.min)}`, ke: { ...kueri, min: undefined } }]
      : []),
    ...(kueri.maks !== undefined
      ? [{ kunci: "maks", teks: `≤ ${juta(kueri.maks)}`, ke: { ...kueri, maks: undefined } }]
      : []),
    ...(kueri.kelompok !== undefined
      ? [
          {
            kunci: "kelompok",
            teks: t("kelompokIni", {
              nama: namaKelompok.get(kueri.kelompok) ?? `#${kueri.kelompok}`,
            }),
            ke: { ...kueri, kelompok: undefined },
          },
        ]
      : []),
  ];
  const sudah = new Set<string>();
  for (const token of hasil.search?.detected ?? []) {
    if (sudah.has(token.key)) continue;
    const nilai = String(token.value);
    let teks: string;
    if (token.type === "sector") {
      if (kueri.sektor.includes(nilai)) continue;
      teks = namaSektor.get(nilai) ?? nilai;
    } else if (token.type === "district") {
      if (kueri.kecamatan.includes(nilai)) continue;
      teks = namaKecamatan.get(nilai) ?? nilai;
    } else {
      if ((token.type === "min" ? kueri.min : kueri.maks) !== undefined) continue;
      teks = `${token.type === "min" ? "≥" : "≤"} ${juta(Number(token.value))}`;
    }
    sudah.add(token.key);
    tanda.push({
      kunci: `ai-${token.key}`,
      teks,
      terbaca: true,
      ke: { ...kueri, abaikan: [...abaikan, token.key] },
    });
  }

  // Koreksi typo yang ditampilkan: sektor/kecamatan memakai nama opsinya.
  const koreksi = persis ? [] : (hasil.search?.corrections ?? []);
  const koreksiKe = koreksi.map((c) => {
    if (c.kind === "keyword") return c.to;
    const token = hasil.search?.detected.find(
      (d) => d.type === c.kind && d.corrected?.to === c.to,
    );
    const slug = token ? String(token.value) : "";
    return (c.kind === "sector" ? namaSektor : namaKecamatan).get(slug) ?? c.to;
  });
  const gabung = (kata: string[]) => kata.map((w) => `“${w}”`).join(ta("correctedJoin"));

  const tujuan = (k: typeof kueri, halaman = 1) => ({
    pathname: "/peluang" as const,
    query: keParameter(k, halaman),
  });

  const teksSaran = ({ filter }: Saran) => {
    switch (filter) {
      case "sektor":
        return saringan.sektor.map((s) => namaSektor.get(s) ?? s).join(", ");
      case "kecamatan":
        return saringan.kecamatan.map((k) => namaKecamatan.get(k) ?? k).join(", ");
      case "modal":
        return t(saringan.modal!);
      case "min":
        return `≥ ${juta(saringan.min!)}`;
      case "maks":
        return `≤ ${juta(saringan.maks!)}`;
      default:
        return t("kelompokIni", {
          nama: namaKelompok.get(saringan.kelompok!) ?? `#${saringan.kelompok}`,
        });
    }
  };
  const saran = hasil.total === 0 && !adaDekat ? saranKosong(semuaBaris, kueri, urai) : [];
  const kosong = (
    <div className="hasil-kosong">
      <h2>{t("kosongJudul")}</h2>
      <p>{t(saran.length > 0 ? "kosongLepas" : "kosongKata")}</p>
      <div>
        {saran.length > 0 ? (
          saran.map((s) => (
            <Link key={s.filter} className="tombol tombol-putih" href={tujuan(s.kueri)} scroll={false}>
              <X aria-hidden />
              {teksSaran(s)}
              <span>{tu("jumlah", { n: s.jumlah })}</span>
            </Link>
          ))
        ) : (
          <Link className="tombol tombol-putih" href="/peluang">
            {t("lihatSemua")}
          </Link>
        )}
      </div>
    </div>
  );

  // Tampilan Peta memuat semua hasil, bukan satu halaman.
  const kartu: OpportunityCardData[] = [...hasil.items];
  if (peta) {
    for (let p = 2; p <= hasil.totalPages; p++) {
      kartu.push(...(await queryOpportunities(locale, { ...cari, page: p })).items);
    }
  }
  const [{ masuk, tersimpan }, letak] = await Promise.all([
    getStatusSimpan([...kartu, ...hasil.nearby].map((o) => o.id)),
    getLetakPin(),
  ]);

  const daftarKartu = (isi: OpportunityCardData[], teratas = true) => (
    <ul className="daftar-kartu">
      {isi.map((o, i) => (
        <li key={o.id}>
          <KartuPeluang
            peluang={o}
            utama={teratas && i === 0}
            sizes="(width >= 1500px) 22vw, (width >= 1181px) 30vw, (width > 620px) 45vw, 90vw"
            masuk={masuk}
            tersimpan={tersimpan.has(o.id)}
          />
        </li>
      ))}
    </ul>
  );

  const contoh = [tb("contoh1"), tb("contoh2"), tb("contoh3"), tb("contoh4")];

  return (
    <div className="halaman peluang" data-tampilan={peta ? "peta" : "daftar"}>
      <header className="peluang-kepala">
        <h1>{t(peta ? "judulPeta" : "judul")}</h1>
        {/* "abaikan" dan "persis" sengaja tidak dibawa: kueri baru mengosongkan keduanya. */}
        <Form
          action={getPathname({ href: "/peluang", locale })}
          scroll={false}
          role="search"
          className="peluang-cari"
        >
          {Object.entries(keParameter({ ...kueri, abaikan: [], persis: false }))
            .filter(([nama]) => nama !== "q")
            .flatMap(([nama, isi]) =>
              [isi].flat().map((v) => (
                <input key={`${nama}-${v}`} type="hidden" name={nama} value={v} />
              )),
            )}
          <Search aria-hidden />
          <label htmlFor="cari" className="sr-only">
            {t("labelCari")}
          </label>
          <input
            key={q}
            id="cari"
            name="q"
            type="search"
            defaultValue={q}
            maxLength={100}
            autoComplete="off"
            autoFocus={sp.fokus === "cari"}
            placeholder={t("contohIsi")}
          />
          <button type="submit" className="tombol">
            {t("cari")}
          </button>
        </Form>
      </header>

      <div className="peluang-tanda">
        {tanda.length > 0 ? (
          <ul aria-label={t("filterAktif")}>
            {tanda.map((x) => (
              <li key={x.kunci}>
                <Link
                  className="tanda"
                  href={tujuan(x.ke)}
                  scroll={false}
                  aria-label={
                    x.terbaca
                      ? ta("detectedAria", { label: x.teks })
                      : t("lepas", { label: x.teks })
                  }
                >
                  {x.terbaca ? (
                    <span className="tanda-ai" title={ta("detectedBadge")}>
                      <Sparkles aria-hidden />
                    </span>
                  ) : null}
                  {x.teks}
                  <X aria-hidden />
                </Link>
              </li>
            ))}
            <li>
              <Link
                className="tanda-teks"
                href={{ pathname: "/peluang", query: peta ? { tampilan: "peta" } : {} }}
                scroll={false}
              >
                {t("hapusSemua")}
              </Link>
            </li>
          </ul>
        ) : (
          <>
            <span className="hero-ai">
              <Sparkles aria-hidden />
              {t("ai")}
            </span>
            <ul aria-label={tb("contohLabel")}>
              {contoh.map((c) => (
                <li key={c}>
                  <Link
                    className="tanda-teks"
                    href={tujuan({ ...kueri, q: c })}
                    prefetch={false}
                    scroll={false}
                  >
                    {c}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {koreksi.length > 0 || persis || hasil.search?.relaxed ? (
        <div className="peluang-catatan" role="status">
          {koreksi.length > 0 ? (
            <p>
              {ta("correctedNote", {
                to: gabung(koreksiKe),
                from: gabung(koreksi.map((c) => c.from)),
              })}{" "}
              <Link href={tujuan({ ...kueri, persis: true })} scroll={false}>
                {ta("exactLink")}
              </Link>
            </p>
          ) : null}
          {persis ? (
            <p>
              {ta("exactActive")}{" "}
              <Link href={tujuan({ ...kueri, persis: false })} scroll={false}>
                {ta("exactBack")}
              </Link>
            </p>
          ) : null}
          {hasil.search?.relaxed ? (
            <p>{ta("relaxedNote", { words: gabung(keywordTokens(hasil.search.residual)) })}</p>
          ) : null}
        </div>
      ) : null}

      {hanyaDekat ? (
        <p className="peluang-dekat-saja">{t("dekatSaja")}</p>
      ) : (
        <div className="peluang-angka">
          <div>
            {hasil.total ? null : <p>{t("tidakAda")}</p>}
            <AngkaBesar
              key={hasil.total}
              nilai={{
                awalan: "",
                angka: formatNumber(hasil.total, locale),
                satuan: t("satuan", { n: hasil.total }),
              }}
              langsung
            />
          </div>
          <dl className="fakta">
            {(
              [
                [t("totalNilai"), ringkasan ? formatRupiahPendek(ringkasan.total, locale) : null],
                [tu("modal"), fakta?.modal],
                [tu("roi"), fakta?.roi],
                [tu("balikModal"), fakta?.balikModal],
                [tu("pekerja"), fakta?.pekerja],
              ] as const
            ).map(([nama, nilai]) => (
              <div key={nama}>
                <dt>{nama}</dt>
                <dd>{nilai ?? "–"}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      <p className="sr-only" role="status">
        {t("ditemukan", { n: hasil.total })}
        {adaDekat ? ` ${t("dekatJumlah", { n: hasil.nearby.length })}` : null}
      </p>

      <BatangFilter
        kueri={kueri}
        terdeteksi={terdeteksi}
        alamat={getPathname({ href: "/peluang", locale })}
        sektor={sektor.map((s) => ({
          slug: s.slug,
          nama: en ? s.nameEn : s.nameId,
          ikon: s.icon,
        }))}
        wilayah={perWilayah(kecamatan, (k) => k.slug).map((w) => ({
          nama: tw(w.kunci ?? "lainnya"),
          kecamatan: w.isi.map((k) => ({ slug: k.slug, nama: k.name })),
        }))}
        kelompok={opsi.clusters.map((c) => ({ id: c.id, nama: c.label }))}
        jumlah={jumlahPerPilihan(semuaBaris, saringan, adaDekat)}
        teksTampilkan={
          hasil.total
            ? t("tampilkan", { n: hasil.total })
            : t(adaDekat ? "tampilkanDekat" : "tidakAda")
        }
      />

      <section className="peluang-hasil" aria-labelledby="peluang-hasil">
        <h2 id="peluang-hasil" className="sr-only">
          {t("tampilan")}
        </h2>
        {peta ? (
          <>
            <PetaPeluang
              kueri={kueri}
              terdeteksi={terdeteksi}
              masuk={masuk}
              labelPeta={tp("label")}
              kecamatan={perKecamatan(cocok).flatMap((k) => {
                const di = cariKecamatan(k.slug);
                return di
                  ? {
                      slug: k.slug,
                      tengah: di.tengah,
                      jumlah: k.jumlah,
                      label: `${k.nama}, ${tu("jumlah", { n: k.jumlah })}`,
                    }
                  : [];
              })}
              proyek={[...kartu, ...hasil.nearby].map((o, i) => ({
                id: o.id,
                slug: o.slug,
                judul: o.title,
                alamat: perId.get(o.id)?.address ?? null,
                kecamatan: o.districtSlug,
                namaKecamatan: o.districtName,
                sektor: o.sectorName,
                ikon: o.sectorIcon,
                nilai: o.valueShort,
                roi: `${angka(o.estRoiPercent)}%`,
                balikModal: tahun(angka(o.paybackYears)),
                foto: o.imageSrc,
                fotoAlt: o.imageAlt,
                tersimpan: tersimpan.has(o.id),
                pin: letak.get(o.slug) ?? null,
                dekat: i >= kartu.length,
              }))}
            >
              {kosong}
            </PetaPeluang>
            <p className="ket-kecil">
              {t("catatanPeta")} {t("catatan")}
            </p>
            <KeteranganFoto />
          </>
        ) : hasil.items.length > 0 || adaDekat ? (
          <>
            {hasil.items.length > 0 ? daftarKartu(hasil.items) : null}
            {adaDekat ? (
              <section className="peluang-dekat" aria-labelledby="hasil-dekat">
                <h2 id="hasil-dekat">{t("dekatJudul")}</h2>
                <p>{t("dekatKet")}</p>
                {daftarKartu(hasil.nearby, hanyaDekat)}
              </section>
            ) : null}
            {hasil.totalPages > 1 ? (
              <nav
                className="halaman-hasil"
                aria-label={t("halaman", { hal: hasil.page, total: hasil.totalPages })}
              >
                {hasil.page > 1 ? (
                  <Link className="tombol tombol-putih" href={tujuan(kueri, hasil.page - 1)}>
                    <ArrowLeft aria-hidden />
                    {t("sebelumnya")}
                  </Link>
                ) : null}
                <span>{t("halaman", { hal: hasil.page, total: hasil.totalPages })}</span>
                {hasil.page < hasil.totalPages ? (
                  <Link className="tombol tombol-putih" href={tujuan(kueri, hasil.page + 1)}>
                    {t("berikutnya")}
                    <ArrowRight aria-hidden />
                  </Link>
                ) : null}
              </nav>
            ) : null}
            <p className="ket-kecil">{t("catatan")}</p>
            <KeteranganFoto />
          </>
        ) : (
          kosong
        )}
      </section>

      <AjakanBiru
        judul={t("ajakan")}
        utama={{ href: "/rekomendasi", teks: t("rekomendasi") }}
        kedua={{ href: "/inquiry", teks: t("tanya") }}
      />
      <CompareBar />
    </div>
  );
}
