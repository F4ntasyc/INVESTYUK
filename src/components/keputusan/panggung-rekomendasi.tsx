"use client";

import { useTranslations } from "next-intl";
import {
  useEffect,
  useLayoutEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";
import { letakTitik } from "@/components/peta/jalan-peta";
import { PetaHidup } from "@/components/peta/peta-hidup";
import { bacaGerak } from "@/components/site/gerak";
import { catatPosisi, geserBaris, type Posisi } from "@/components/site/geser-baris";
import { SectorIcon } from "@/components/site/sector-icon";
import { Link, useRouter } from "@/i18n/navigation";
import {
  alamatRekomendasi,
  PILIHAN_KOSONG,
  PRIORITAS,
  tanpaPilihan,
  type PilihanRek,
} from "@/lib/keputusan/rekomendasi";
import { MODAL } from "@/lib/peluang/kueri";
import { cariKecamatan } from "@/lib/peta/kecamatan";

type Opsi = { slug: string; nama: string; ikon?: string | null };

function Pilihan({
  jenis,
  nama,
  nilai,
  nyala,
  onUbah,
  children,
}: {
  jenis: "checkbox" | "radio";
  nama: string;
  nilai: string;
  nyala: boolean;
  onUbah: () => void;
  children: React.ReactNode;
}) {
  return (
    <label className="pil">
      <input type={jenis} name={nama} value={nilai} checked={nyala} onChange={onUbah} />
      <span>{children}</span>
    </label>
  );
}

/** Kecamatan hasil beserta peringkat yang ada di dalamnya; tiga nomor per baris. */
function NomorDiPeta({ hasil }: { hasil: string[] }) {
  return [...new Set(hasil)].flatMap((slug) => {
    const wilayah = cariKecamatan(slug);
    if (!wilayah) return [];
    const nomor = hasil.flatMap((s, i) => (s === slug ? [i + 1] : []));
    return nomor.map((n, i) => {
      const seBaris = Math.min(3, nomor.length - Math.floor(i / 3) * 3);
      return (
        <span
          key={n}
          className="peta-titik nomor-peta"
          style={
            {
              ...letakTitik(wilayah.tengah),
              "--dx": (i % 3) - (seBaris - 1) / 2,
              "--dy": Math.floor(i / 3) - (Math.ceil(nomor.length / 3) - 1) / 2,
            } as React.CSSProperties
          }
        >
          {n}
        </span>
      );
    });
  });
}

/**
 * Kepala, peta, dan formulir /rekomendasi. Setiap perubahan menulis alamat baru; server
 * menghitung ulang dan mengirim daftar hasilnya sebagai `children` (<li data-id data-kec>).
 */
export function PanggungRekomendasi({
  pilihan: dariAlamat,
  aksi,
  sektor,
  kecamatan,
  contoh,
  hasil,
  skorTertinggi,
  kepala,
  judulHasil,
  aksiHasil,
  keterangan,
  children,
}: {
  pilihan: PilihanRek;
  /** Alamat halaman untuk pengiriman tanpa JavaScript. */
  aksi: string;
  sektor: Opsi[];
  kecamatan: Opsi[];
  contoh: { teks: string; pilihan: PilihanRek }[];
  /** Kecamatan tiap hasil, menurut peringkat. */
  hasil: string[];
  /** Teks tombol "Lihat hasil" di HP. */
  skorTertinggi: string;
  /** Judul halaman dan batang 100 poin. */
  kepala: React.ReactNode;
  judulHasil: string;
  aksiHasil: React.ReactNode;
  keterangan: React.ReactNode;
  children: React.ReactNode;
}) {
  const t = useTranslations("keputusan.rekomendasi");
  const router = useRouter();
  const [memuat, mulai] = useTransition();
  const [pilihan, setPilihan] = useOptimistic(dariAlamat);
  const [sorot, setSorot] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const daftarRef = useRef<HTMLOListElement>(null);
  const judulRef = useRef<HTMLHeadingElement>(null);
  /** Letak baris sebelum pilihan diubah; null sampai pengunjung mengubah sesuatu. */
  const posisiRef = useRef<Posisi | null>(null);
  const fokusRef = useRef(false);
  const kosong = tanpaPilihan(pilihan);

  const pindah = (baru: PilihanRek) => {
    posisiRef.current = catatPosisi(daftarRef.current);
    mulai(() => {
      setPilihan(baru);
      router.replace(alamatRekomendasi(baru), { scroll: false });
    });
  };
  const balik = (grup: "sektor" | "kecamatan", slug: string) =>
    pindah({
      ...pilihan,
      [grup]: pilihan[grup].includes(slug)
        ? pilihan[grup].filter((s) => s !== slug)
        : [...pilihan[grup], slug],
    });

  // Baris yang pindah peringkat digeser dari tempat lamanya.
  useLayoutEffect(() => {
    if (posisiRef.current) posisiRef.current = geserBaris(daftarRef.current, posisiRef.current);
  }, [children]);

  // Contoh yang diklik hilang dari halaman, jadi fokusnya dipindah ke judul hasil.
  useEffect(() => {
    if (!fokusRef.current || tanpaPilihan(dariAlamat)) return;
    fokusRef.current = false;
    judulRef.current?.focus({ preventScroll: true });
  }, [dariAlamat]);

  // Formulir yang lebih tinggi dari layar menempel di bagian bawahnya.
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const atur = () => {
      form.style.top = `${Math.min(84, window.innerHeight - form.offsetHeight - 20)}px`;
    };
    const pengamat = new ResizeObserver(atur);
    pengamat.observe(form);
    window.addEventListener("resize", atur);
    return () => {
      pengamat.disconnect();
      window.removeEventListener("resize", atur);
    };
  }, []);

  const banyak = (grup: "sektor" | "kecamatan", opsi: Opsi[]) =>
    opsi.map((o) => (
      <Pilihan
        key={o.slug}
        jenis="checkbox"
        nama={grup}
        nilai={o.slug}
        nyala={pilihan[grup].includes(o.slug)}
        onUbah={() => balik(grup, o.slug)}
      >
        {o.ikon === undefined ? null : <SectorIcon name={o.ikon} aria-hidden />}
        {o.nama}
      </Pilihan>
    ));

  return (
    <>
      <header className="rekom-kepala">
        <div>{kepala}</div>
        <div className="rekom-peta">
          <PetaHidup
            label={t("peta")}
            nyala={hasil}
            terpilih={pilihan.kecamatan}
            tanpaNama
            sorot={sorot}
            onSorot={setSorot}
            onPilih={(slug) => {
              if (kecamatan.some((k) => k.slug === slug)) balik("kecamatan", slug);
            }}
          >
            <NomorDiPeta hasil={hasil} />
          </PetaHidup>
        </div>
      </header>

      <div className="rekom-badan">
        <form
          ref={formRef}
          className="rekom-form"
          method="get"
          action={aksi}
          onSubmit={(e) => {
            // Dengan JavaScript pilihan sudah berlaku; tombolnya hanya menggulir ke hasil.
            e.preventDefault();
            judulRef.current?.scrollIntoView({
              behavior: bacaGerak() === "mati" ? "instant" : "smooth",
            });
          }}
        >
          <div className="rekom-baris">
            <h2>{t("pilihan")}</h2>
            {kosong ? null : (
              <Link
                className="tautan"
                href="/rekomendasi"
                prefetch={false}
                onClick={(e) => {
                  e.preventDefault();
                  pindah(PILIHAN_KOSONG);
                  formRef.current?.querySelector("input")?.focus({ preventScroll: true });
                }}
              >
                {t("kosongkan")}
              </Link>
            )}
          </div>
          <fieldset>
            <legend>{t("sektor")}</legend>
            <p>{t("bolehBanyak")}</p>
            <div>{banyak("sektor", sektor)}</div>
          </fieldset>
          <fieldset>
            <legend>{t("modal")}</legend>
            <div>
              {([undefined, ...MODAL] as const).map((m) => (
                <Pilihan
                  key={m ?? ""}
                  jenis="radio"
                  nama="modal"
                  nilai={m ?? ""}
                  nyala={pilihan.modal === m}
                  onUbah={() => pindah({ ...pilihan, modal: m })}
                >
                  {t(m ?? "modalSemua")}
                </Pilihan>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>{t("kecamatan")}</legend>
            <p>{t("bolehPeta")}</p>
            <div>{banyak("kecamatan", kecamatan)}</div>
          </fieldset>
          <fieldset>
            <legend>{t("prioritas")}</legend>
            <div>
              {([undefined, ...PRIORITAS] as const).map((p) => (
                <Pilihan
                  key={p ?? ""}
                  jenis="radio"
                  nama="prioritas"
                  nilai={p ?? ""}
                  nyala={pilihan.prioritas === p}
                  onUbah={() => pindah({ ...pilihan, prioritas: p })}
                >
                  {t(p ?? "prioritasSemua")}
                </Pilihan>
              ))}
            </div>
          </fieldset>
          <button type="submit" className="tombol rekom-kirim">
            <span className="perlu-js">{skorTertinggi}</span>
            <span className="tanpa-js">{t("kirim")}</span>
          </button>
        </form>

        <section
          className="rekom-hasil"
          aria-label={t("hasil")}
          data-memuat={memuat ? "" : undefined}
        >
          <div className="rekom-baris">
            <h2 ref={judulRef} tabIndex={-1}>
              {judulHasil}
            </h2>
            {aksiHasil}
          </div>
          {tanpaPilihan(dariAlamat) ? (
            <>
              <p className="rekom-ket">{t("belumKet")}</p>
              <ul className="rekom-contoh">
                {contoh.map((c) => (
                  <li key={c.teks}>
                    <Link
                      href={alamatRekomendasi(c.pilihan)}
                      prefetch={false}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                        e.preventDefault();
                        fokusRef.current = true;
                        pindah(c.pilihan);
                      }}
                    >
                      {c.teks}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          <ol
            ref={daftarRef}
            aria-busy={memuat}
            onPointerOver={(e) => {
              if (e.pointerType === "mouse")
                setSorot(
                  (e.target as Element).closest<HTMLElement>("[data-kec]")?.dataset.kec ?? null,
                );
            }}
            onPointerLeave={() => setSorot(null)}
          >
            {children}
          </ol>
          {keterangan}
        </section>
      </div>
    </>
  );
}
