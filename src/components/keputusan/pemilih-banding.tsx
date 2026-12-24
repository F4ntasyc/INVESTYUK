"use client";

import { Plus, Search, X } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useCariLangsung } from "@/components/site/cari-langsung";
import { isSvg } from "@/components/site/container";
import { bacaBanding } from "@/components/site/pilihan-banding";
import { useRouter } from "@/i18n/navigation";
import { PANJANG_MIN } from "@/lib/beranda/cari";
import { isi } from "@/lib/teks";
import { TautanBanding } from "./tautan-banding";

const JUMLAH = 12;

const Buka = createContext<{ buka: boolean; setBuka: (buka: boolean) => void }>({
  buka: false,
  setBuka: () => {},
});

/** Menyimpan apakah kotak "Tambah peluang" sedang terbuka. */
export function RuangPemilih({ children }: { children: React.ReactNode }) {
  const [buka, setBuka] = useState(false);
  return <Buka value={{ buka, setBuka }}>{children}</Buka>;
}

export function TombolTambah() {
  const t = useTranslations("keputusan.banding");
  const { buka, setBuka } = useContext(Buka);
  return (
    <button
      id="tambah-banding"
      type="button"
      className="banding-tambah perlu-js"
      aria-expanded={buka}
      onClick={() => setBuka(!buka)}
    >
      <Plus aria-hidden />
      {t("tambah")}
    </button>
  );
}

export type Calon = {
  id: number;
  judul: string;
  sektor: string;
  kecamatan: string;
  nilai: string;
  foto: string;
};

/** Pencarian peluang untuk ditambahkan ke perbandingan. */
export function KotakPemilih({
  ids,
  awal,
  tetap = false,
}: {
  ids: number[];
  /** Isi daftar sebelum mengetik. */
  awal: Calon[];
  /** Selalu terbuka, untuk halaman yang masih kosong. */
  tetap?: boolean;
}) {
  const t = useTranslations("keputusan.banding");
  const { buka, setBuka } = useContext(Buka);
  const { hasil, cari } = useCariLangsung(JUMLAH);
  const [teks, setTeks] = useState("");
  const isian = useRef<HTMLInputElement>(null);
  const daftar = useRef<HTMLUListElement>(null);
  const terbuka = tetap || buka;

  useEffect(() => {
    if (!tetap && buka) isian.current?.focus();
  }, [tetap, buka]);

  if (!terbuka) return null;

  const mencari = teks.trim().length >= PANJANG_MIN;
  const calon = (mencari && hasil ? hasil.data.hasil : awal).filter((o) => !ids.includes(o.id));
  const selesai = mencari && hasil?.q === teks.trim();

  const tutup = () => {
    setTeks("");
    cari("");
    if (tetap) return isian.current?.focus();
    setBuka(false);
    document.getElementById("tambah-banding")?.focus();
  };

  return (
    <div
      className="pemilih perlu-js"
      role="group"
      aria-label={t("tambah")}
      onKeyDown={(e) => {
        if (e.key === "Escape") tutup();
      }}
    >
      <div className="pemilih-cari">
        <Search aria-hidden />
        <input
          ref={isian}
          type="search"
          value={teks}
          maxLength={100}
          autoComplete="off"
          aria-label={t("cari")}
          placeholder={t("cariContoh")}
          onChange={(e) => {
            setTeks(e.target.value);
            cari(e.target.value);
          }}
          onKeyDown={(e) => {
            // Enter memilih yang teratas, tetapi hanya bila daftarnya sudah untuk teks ini.
            if (e.key === "Enter" && (selesai || !mencari))
              daftar.current?.querySelector("a")?.click();
          }}
        />
        {tetap && !teks ? null : (
          <button type="button" aria-label={t("tutup")} onClick={tutup}>
            <X aria-hidden />
          </button>
        )}
      </div>
      <p role="status" className="sr-only">
        {selesai && calon.length ? isi(t.raw("ditemukan"), { n: calon.length }) : ""}
      </p>
      {calon.length > 0 ? (
        <ul ref={daftar} data-lenis-prevent>
          {calon.map((o) => (
            <li key={o.id}>
              <TautanBanding ids={[...ids, o.id]} replace scroll={false}>
                <span className="pemilih-foto">
                  <Image src={o.foto} alt="" fill sizes="66px" unoptimized={isSvg(o.foto)} />
                </span>
                <span>
                  <b>{o.judul}</b>
                  <small>
                    {o.sektor}, {o.kecamatan}
                  </small>
                </span>
                <strong>{o.nilai}</strong>
              </TautanBanding>
            </li>
          ))}
        </ul>
      ) : (
        <p className="pemilih-kosong" role="status">
          {selesai ? t("takCocok") : ""}
        </p>
      )}
    </div>
  );
}

/**
 * /bandingkan tanpa ?ids=: bila browser ini sudah punya pilihan, pindah ke alamat lengkapnya.
 * Selain itu tampilkan `children` (keadaan kosong dari server).
 */
export function PilihanTersimpan({ children }: { children: React.ReactNode }) {
  const t = useTranslations("keputusan.banding");
  const router = useRouter();
  const [memuat, setMemuat] = useState(false);

  useEffect(() => {
    const ids = bacaBanding();
    if (ids.length === 0) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- baru bisa dibaca di browser
    setMemuat(true);
    router.replace(`/bandingkan?ids=${ids.join(",")}`, { scroll: false });
  }, [router]);

  return memuat ? (
    <p className="banding-memuat" role="status">
      {t("memuat")}
    </p>
  ) : (
    children
  );
}

/** Judul halaman; menerima fokus bila tombol yang tadi ditekan sudah hilang dari halaman. */
export function JudulBanding({ kunci, children }: { kunci: string; children: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const lama = useRef(kunci);
  useEffect(() => {
    if (lama.current === kunci) return;
    lama.current = kunci;
    if (!document.activeElement || document.activeElement === document.body)
      ref.current?.focus({ preventScroll: true });
  }, [kunci]);
  return (
    <h1 ref={ref} tabIndex={-1}>
      {children}
    </h1>
  );
}
