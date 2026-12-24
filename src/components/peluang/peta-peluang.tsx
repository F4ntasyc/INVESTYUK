"use client";

import { Anchor, Undo2, X } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { JalanPeta, letakTitik } from "@/components/peta/jalan-peta";
import { PetaHidup } from "@/components/peta/peta-hidup";
import { CompareButton } from "@/components/site/compare-button";
import { isSvg } from "@/components/site/container";
import { bacaGerak } from "@/components/site/gerak";
import { SaveButton } from "@/components/site/save-button";
import { SectorIcon } from "@/components/site/sector-icon";
import { Link } from "@/i18n/navigation";
import { klikKecamatan, lepasKecamatan, type Kueri, type Terdeteksi } from "@/lib/peluang/kueri";
import { PELABUHAN, type Titik } from "@/lib/peta/pin";
import { useKueri } from "./pakai-kueri";

export type ProyekPeta = {
  id: number;
  slug: string;
  judul: string;
  alamat: string | null;
  kecamatan: string;
  namaKecamatan: string;
  sektor: string;
  ikon: string | null;
  nilai: string;
  roi: string;
  balikModal: string;
  foto: string;
  fotoAlt: string;
  tersimpan: boolean;
  /** Null bila kecamatannya belum ada di peta. */
  pin: Titik | null;
  /** Hasil dekat: ditemukan dari kemiripan makna; selalu di akhir daftar. */
  dekat: boolean;
};

const sempit = () => window.innerWidth < 900;
const gulir = (): ScrollBehavior => (bacaGerak() === "mati" ? "instant" : "smooth");

/** Tampilan Peta /peluang: semua hasil di daftar, dan pinnya di peta fiktif. */
export function PetaPeluang({
  proyek,
  kecamatan,
  kueri: dariAlamat,
  terdeteksi,
  masuk,
  labelPeta,
  children,
}: {
  proyek: ProyekPeta[];
  /** Kecamatan yang punya hasil, dengan titik tengah dan jumlahnya. */
  kecamatan: { slug: string; tengah: Titik; jumlah: number; label: string }[];
  kueri: Kueri;
  terdeteksi: Terdeteksi;
  masuk: boolean;
  labelPeta: string;
  /** Keadaan kosong dari server. */
  children?: React.ReactNode;
}) {
  const t = useTranslations("jelajah.peluang");
  const tu = useTranslations("jelajah.umum");
  const tp = useTranslations("jelajah.peta");
  const { kueri, pindah } = useKueri(dariAlamat);
  const daftarRef = useRef<HTMLUListElement>(null);
  const kartuRef = useRef<HTMLDivElement>(null);
  const bidangRef = useRef<HTMLDivElement>(null);
  const diamRef = useRef(0);
  const [pilihan, setPilihan] = useState<string | null>(null);
  /** Di HP peta mendekat ke kecamatan proyek yang dipilih. */
  const [dekat, setDekat] = useState(false);
  const [tunjuk, setTunjuk] = useState<string | null>(null);
  const [sorot, setSorot] = useState<string | null>(null);

  const terpilih = proyek.find((p) => p.slug === pilihan) ?? null;
  const dekatPertama = proyek.find((p) => p.dekat);
  const difilter = [...new Set([...dariAlamat.kecamatan, ...terdeteksi.kecamatan])];
  const adaHasil = kecamatan.map((k) => k.slug);
  const fokus = dekat && terpilih ? [terpilih.kecamatan] : difilter.length ? difilter : null;

  /** Kartu di atas pinnya, atau di sampingnya bila tidak muat; selalu di dalam peta. */
  const tataKartu = useCallback(() => {
    const kartu = kartuRef.current;
    const bidang = bidangRef.current;
    const pin = bidang?.querySelector<HTMLElement>(".pin[data-aktif]");
    if (!kartu || !bidang || !pin) return;
    const b = bidang.getBoundingClientRect();
    const p = pin.getBoundingClientRect();
    const [x, y] = [p.left + p.width / 2 - b.left, p.bottom - 2 - b.top];
    const [w, h] = [kartu.offsetWidth, kartu.offsetHeight];
    let kiri = x - w / 2;
    let atas = y - h - 50;
    if (atas < 8) {
      atas = Math.max(8, Math.min(y - h / 2, b.height - h - 8));
      kiri = x + w + 30 > b.width ? x - w - 26 : x + 26;
    }
    kiri = Math.max(8, Math.min(kiri, b.width - w - 8));
    kartu.style.transform = `translate(${kiri.toFixed(1)}px, ${atas.toFixed(1)}px)`;
  }, []);
  useLayoutEffect(tataKartu, [pilihan, tataKartu]);

  const pilih = (slug: string | null, dari: "pin" | "daftar" | "geser") => {
    setPilihan(slug);
    setDekat(slug !== null && sempit());
    const daftar = daftarRef.current;
    const baris = slug && daftar?.querySelector<HTMLElement>(`[data-slug="${slug}"]`);
    if (!daftar || !baris || dari === "geser") return;
    // Selama daftar digulir oleh kode, gulirannya tidak ikut memilih.
    diamRef.current = performance.now() + 700;
    const b = baris.getBoundingClientRect();
    const d = daftar.getBoundingClientRect();
    if (sempit())
      daftar.scrollBy({ left: b.left - d.left - (d.width - b.width) / 2, behavior: gulir() });
    else if (b.top < d.top || b.bottom > d.bottom)
      daftar.scrollBy({ top: b.top - d.top - d.height / 3, behavior: gulir() });
  };
  const tutup = () => {
    const pin = bidangRef.current?.querySelector<HTMLElement>(".pin[data-aktif]");
    pilih(null, "pin");
    pin?.focus({ preventScroll: true });
  };

  // Di HP: kartu yang digeser ke tengah menentukan proyek yang dituju peta.
  const pilihRef = useRef(pilih);
  useEffect(() => {
    pilihRef.current = pilih;
  });
  useEffect(() => {
    const daftar = daftarRef.current;
    if (!daftar) return;
    let jam: ReturnType<typeof setTimeout>;
    const saatGulir = () => {
      if (!sempit() || performance.now() < diamRef.current) return;
      clearTimeout(jam);
      jam = setTimeout(() => {
        const d = daftar.getBoundingClientRect();
        const tengah = d.left + d.width / 2;
        const jarak = (el: Element) => {
          const b = el.getBoundingClientRect();
          return Math.abs(b.left + b.width / 2 - tengah);
        };
        const [baris] = [...daftar.querySelectorAll(":scope > [data-slug]")].sort((a, b) => jarak(a) - jarak(b));
        pilihRef.current((baris as HTMLElement).dataset.slug ?? null, "geser");
      }, 140);
    };
    daftar.addEventListener("scroll", saatGulir, { passive: true });
    return () => {
      clearTimeout(jam);
      daftar.removeEventListener("scroll", saatGulir);
    };
  }, []);

  const klikDistrik = (slug: string) => {
    pilih(null, "pin");
    pindah(klikKecamatan(kueri, slug, terdeteksi));
  };
  const sorotan = (slug: string) => ({
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") setTunjuk(slug);
    },
    onPointerLeave: () => setTunjuk(null),
    onFocus: () => setTunjuk(slug),
    onBlur: () => setTunjuk(null),
  });

  return (
    <div
      className="peta-peluang"
      onKeyDown={(e) => {
        if (e.key === "Escape" && pilihan) tutup();
      }}
    >
      {proyek.length === 0 ? <div className="peta-daftar peta-kosong">{children}</div> : null}
      <ul
        ref={daftarRef}
        className="peta-daftar"
        data-lenis-prevent=""
        aria-label={t("daftarPeta")}
        hidden={proyek.length === 0}
      >
        {proyek.map((p) => (
          <Fragment key={p.id}>
            {p === dekatPertama ? (
              <li className="peta-dekat">
                <h2>{t("dekatJudul")}</h2>
                <p>{t("dekatKet")}</p>
              </li>
            ) : null}
            <li
              data-slug={p.slug}
              data-aktif={p.slug === pilihan ? "" : undefined}
              data-tunjuk={p.slug === tunjuk ? "" : undefined}
              {...sorotan(p.slug)}
            >
              <div className="baris-foto">
                <Image
                  src={p.foto}
                  alt={p.fotoAlt}
                  fill
                  sizes="116px"
                  unoptimized={isSvg(p.foto)}
                />
              </div>
              <div>
                <h3>
                  <button
                    type="button"
                    aria-pressed={p.slug === pilihan}
                    onClick={() => pilih(p.slug, "daftar")}
                  >
                    {p.judul}
                  </button>
                </h3>
                <p>{p.alamat ?? p.namaKecamatan}</p>
                <p className="peta-angka">
                  <b>
                    <span className="sr-only">{tu("nilai")}: </span>
                    {p.nilai}
                  </b>
                  <span>
                    {tu("roi")} {p.roi}
                  </span>
                  <span>
                    {tu("balikModal")} {p.balikModal}
                  </span>
                </p>
                <Link className="peta-detail" href={`/peluang/${p.slug}`}>
                  {tu("lihatDetail")}
                  <span className="sr-only"> {p.judul}</span>
                </Link>
                {p.pin ? null : <span className="peta-tanpa-pin">{t("tanpaPin")}</span>}
              </div>
            </li>
          </Fragment>
        ))}
      </ul>

      <div ref={bidangRef} className="peta-bidang">
        <PetaHidup
          label={labelPeta}
          gaya="datar"
          nyala={difilter.length || adaHasil.length ? (difilter.length ? difilter : adaHasil) : null}
          fokus={fokus}
          sorot={sorot}
          onSorot={setSorot}
          onPilih={klikDistrik}
          onLuar={() => pilih(null, "pin")}
          onPindah={tataKartu}
          lapisan={<JalanPeta />}
        >
          {PELABUHAN.map((p) => (
            <span
              key={p.nama}
              className="peta-titik pelabuhan"
              style={letakTitik(p.titik)}
              aria-hidden="true"
            >
              <i>
                <Anchor />
              </i>
              <span>{p.nama}</span>
            </span>
          ))}
          {proyek.map((p, i) =>
            p.pin ? (
              <button
                key={p.id}
                type="button"
                className="peta-titik pin"
                style={{ ...letakTitik(p.pin), "--i": i } as React.CSSProperties}
                aria-label={`${p.judul}, ${p.namaKecamatan}, ${p.nilai}`}
                aria-pressed={p.slug === pilihan}
                data-dekat={p.dekat ? "" : undefined}
                data-aktif={p.slug === pilihan ? "" : undefined}
                data-tunjuk={p.slug === tunjuk ? "" : undefined}
                onClick={() => pilih(p.slug === pilihan ? null : p.slug, "pin")}
                {...sorotan(p.slug)}
              >
                <SectorIcon name={p.ikon} />
              </button>
            ) : null,
          )}
          {kecamatan.map((k) => (
            <button
              key={k.slug}
              type="button"
              className="peta-titik angka-kecamatan"
              style={letakTitik(k.tengah)}
              aria-label={k.label}
              onClick={() => klikDistrik(k.slug)}
            >
              {k.jumlah}
            </button>
          ))}
        </PetaHidup>

        {terpilih?.pin ? (
          <div ref={kartuRef} className="kartu-pin" role="group" aria-label={terpilih.judul}>
            <div className="baris-foto">
              <Image
                src={terpilih.foto}
                alt={terpilih.fotoAlt}
                fill
                sizes="292px"
                unoptimized={isSvg(terpilih.foto)}
              />
              <span className="kartu-sektor">
                <SectorIcon name={terpilih.ikon} />
                {terpilih.sektor}
              </span>
              <button type="button" className="tutup-pin" aria-label={t("tutup")} onClick={tutup}>
                <X aria-hidden />
              </button>
            </div>
            <h3>{terpilih.judul}</h3>
            <p>{terpilih.alamat ?? terpilih.namaKecamatan}</p>
            <p className="kartu-pin-nilai">{terpilih.nilai}</p>
            <dl className="kartu-angka">
              <div>
                <dt>{tu("roi")}</dt>
                <dd>{terpilih.roi}</dd>
              </div>
              <div>
                <dt>{tu("balikModal")}</dt>
                <dd>{terpilih.balikModal}</dd>
              </div>
            </dl>
            <div className="kartu-pin-aksi">
              <Link className="tombol" href={`/peluang/${terpilih.slug}`}>
                {tu("lihatDetail")}
              </Link>
              <SaveButton
                key={`simpan-${terpilih.id}`}
                opportunityId={terpilih.id}
                initialSaved={terpilih.tersimpan}
                isLoggedIn={masuk}
                varian="ikon"
                judul={terpilih.judul}
              />
              <CompareButton
                key={`banding-${terpilih.id}`}
                id={terpilih.id}
                varian="ikon"
                judul={terpilih.judul}
              />
            </div>
          </div>
        ) : null}

        {fokus ? (
          <button
            type="button"
            className="seluruh-kabupaten"
            onClick={() => {
              pilih(null, "pin");
              if (difilter.length) pindah(lepasKecamatan(kueri, terdeteksi));
            }}
          >
            <Undo2 aria-hidden />
            {t("seluruh")}
          </button>
        ) : null}
        <p className="legenda-peta" aria-hidden="true">
          <span>
            <i className="legenda-jalan" />
            {tp("jalan")}
          </span>
          <span>
            <i className="legenda-rute" />
            {tp("rute")}
          </span>
          <span>
            <Anchor />
            {tp("pelabuhan")}
          </span>
        </p>
      </div>
    </div>
  );
}
