"use client";

import { Search, X } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { PANJANG_MIN } from "@/lib/beranda/cari";
import { isi } from "@/lib/teks";
import { useCariLangsung } from "./cari-langsung";
import { isSvg } from "./container";

const JUMLAH = 12;

export type Calon = {
  id: number;
  slug: string;
  judul: string;
  sektor: string;
  kecamatan: string;
  nilai: string;
  foto: string;
};

/** Foto, judul, lokasi, dan nilai satu peluang dalam satu baris. */
export function BarisCalon({ calon: o }: { calon: Calon }) {
  return (
    <>
      <span className="pemilih-foto">
        <Image src={o.foto} alt="" fill sizes="92px" unoptimized={isSvg(o.foto)} />
      </span>
      <span>
        <b>{o.judul}</b>
        <small>
          {o.sektor}, {o.kecamatan}
        </small>
      </span>
      <strong>{o.nilai}</strong>
    </>
  );
}

/** Pencarian kecil untuk memilih satu peluang; dipakai /bandingkan dan /inquiry. */
export function KotakCari({
  label,
  awal,
  kecuali = [],
  depan,
  tetap = false,
  onTutup,
  bungkus,
}: {
  label: string;
  /** Isi daftar sebelum mengetik. */
  awal: Calon[];
  /** Id yang tidak ditampilkan. */
  kecuali?: number[];
  /** Pilihan pertama di daftar, hanya sebelum mengetik. */
  depan?: React.ReactNode;
  /** Selalu terbuka: fokus tidak diambil, dan tombol tutup hanya mengosongkan kolomnya. */
  tetap?: boolean;
  onTutup?: () => void;
  /** Tautan atau tombol yang memilih `calon`. */
  bungkus: (calon: Calon, isi: React.ReactNode) => React.ReactNode;
}) {
  const t = useTranslations("keputusan.banding");
  const { hasil, cari } = useCariLangsung(JUMLAH);
  const [teks, setTeks] = useState("");
  const isian = useRef<HTMLInputElement>(null);
  const daftar = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!tetap) isian.current?.focus();
  }, [tetap]);

  const mencari = teks.trim().length >= PANJANG_MIN;
  const calon = (mencari && hasil ? hasil.data.hasil : awal).filter((o) => !kecuali.includes(o.id));
  const selesai = mencari && hasil?.q === teks.trim();
  const tampilDepan = depan && !teks.trim();

  const tutup = () => {
    setTeks("");
    cari("");
    if (tetap) isian.current?.focus();
    else onTutup?.();
  };

  return (
    <div
      className="pemilih perlu-js"
      role="group"
      aria-label={label}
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
            if (e.key !== "Enter") return;
            e.preventDefault(); // jangan mengirim form di sekelilingnya
            // Enter memilih yang teratas, tetapi hanya bila daftarnya sudah untuk teks ini.
            if (selesai || (!mencari && !depan))
              daftar.current?.querySelector<HTMLElement>("a, button")?.click();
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
      {calon.length > 0 || tampilDepan ? (
        <ul ref={daftar} data-lenis-prevent>
          {tampilDepan ? <li>{depan}</li> : null}
          {calon.map((o) => (
            <li key={o.id}>{bungkus(o, <BarisCalon calon={o} />)}</li>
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
