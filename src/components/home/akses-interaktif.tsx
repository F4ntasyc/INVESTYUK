"use client";

import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useBolehGerak } from "./pakai-terlihat";

const PUTAR_MS = 4200;

export type ButirAkses = {
  key: string;
  href: string;
  judul: string;
  hitungan: { angka: string; satuan: string } | null;
  panel: React.ReactNode;
};

/** Enam tautan dan panel cuplikan yang berganti sendiri, atau mengikuti mouse/fokus. */
export function AksesInteraktif({ butir, latar }: { butir: ButirAkses[]; latar: React.ReactNode }) {
  const wadah = useRef<HTMLDivElement>(null);
  const [aktif, setAktif] = useState(0);
  const [ditahan, setDitahan] = useState(false);
  const berputar = useBolehGerak(wadah) && !ditahan;

  useEffect(() => {
    if (!berputar) return;
    const jam = setTimeout(() => setAktif((i) => (i + 1) % butir.length), PUTAR_MS);
    return () => clearTimeout(jam);
  }, [berputar, aktif, butir.length]);

  const pilih = (i: number) => {
    setDitahan(true);
    setAktif(i);
  };

  return (
    <div
      ref={wadah}
      className="akses"
      data-berputar={berputar ? "" : undefined}
      onPointerLeave={(e) => {
        if (!e.currentTarget.contains(document.activeElement)) setDitahan(false);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setDitahan(false);
      }}
    >
      <ul className="akses-daftar">
        {butir.map((b, i) => (
          <li key={b.key} data-aktif={i === aktif ? "" : undefined}>
            <Link
              href={b.href}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") pilih(i);
              }}
              onFocus={() => pilih(i)}
            >
              {b.judul}
              {b.hitungan ? (
                <span>
                  <b>{b.hitungan.angka}</b> <span>{b.hitungan.satuan}</span>
                </span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
      <div className="akses-panel">
        {latar}
        {butir.map((b, i) => (
          <div key={b.key} className="akses-isi" data-aktif={i === aktif ? "" : undefined}>
            {b.panel}
          </div>
        ))}
      </div>
    </div>
  );
}
