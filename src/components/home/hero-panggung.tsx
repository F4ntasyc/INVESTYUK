"use client";

import { Search, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { HasilLangsung, useCariLangsung } from "@/components/site/cari-langsung";
import { Link } from "@/i18n/navigation";
import { KECAMATAN_PETA } from "@/lib/peta/kecamatan";
import { HeroPeta, type KartuHero } from "./hero-peta";

/**
 * Kolom cari dan peta hero. Tanpa JavaScript form tetap GET biasa ke /peluang dan
 * contoh kueri tetap tautan; judul (`kepala`) dan statistik (`kaki`) dari server.
 */
export function HeroPanggung({
  aksi,
  contoh,
  tur,
  ikonSektor,
  kepala,
  kaki,
}: {
  aksi: string;
  contoh: string[];
  tur: KartuHero[];
  ikonSektor: Record<string, string>;
  kepala: React.ReactNode;
  kaki: React.ReactNode;
}) {
  const t = useTranslations("beranda.hero");
  const { hasil, cari, bersih } = useCariLangsung();
  // Mouse di atas contoh kueri: lokasinya disorot di peta tanpa membuka daftar hasil.
  const intip = useCariLangsung();
  const [buka, setBuka] = useState(false);
  const [petunjuk, setPetunjuk] = useState(contoh[0]);
  const wadah = useRef<HTMLDivElement>(null);
  const kolom = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!buka) return;
    const luar = (e: PointerEvent) => {
      if (!wadah.current?.contains(e.target as Node)) setBuka(false);
    };
    document.addEventListener("pointerdown", luar);
    return () => document.removeEventListener("pointerdown", luar);
  }, [buka]);

  const isiDenganContoh = (q: string) => {
    if (kolom.current) kolom.current.value = q;
    intip.bersih();
    cari(q, 0);
    setBuka(true);
  };

  return (
    <>
      <div className="hero-kepala">
        {kepala}
        <div
          ref={wadah}
          onBlur={(e) => {
            // relatedTarget kosong = klik ke bidang kosong atau pindah tab; ditangani pointerdown.
            if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setBuka(false);
          }}
          onKeyDown={(e) => {
            if (e.key !== "Escape" || !kolom.current) return;
            e.preventDefault();
            kolom.current.value = "";
            kolom.current.focus();
            setBuka(false);
            bersih();
          }}
        >
          <form action={aksi} method="get" role="search" className="hero-cari">
            <Search aria-hidden />
            <label htmlFor="hero-search" className="sr-only">
              {t("label")}
            </label>
            <input
              ref={kolom}
              id="hero-search"
              name="q"
              type="search"
              required
              maxLength={100}
              autoComplete="off"
              placeholder={petunjuk}
              onChange={(e) => {
                intip.bersih();
                cari(e.target.value);
                setBuka(true);
              }}
              onFocus={() => setBuka(true)}
            />
            <button type="submit" className="tombol">
              {t("tombol")}
            </button>
            <HasilLangsung hasil={hasil} buka={buka} />
          </form>
          <div className="hero-contoh">
            <span className="hero-ai">
              <Sparkles aria-hidden />
              {t("ai")}
            </span>
            <ul aria-label={t("contohLabel")}>
              {contoh.map((q) => (
                <li key={q}>
                  <Link
                    href={{ pathname: "/peluang", query: { q } }}
                    prefetch={false}
                    onClick={(e) => {
                      // Buka di tab/jendela baru tetap berlaku seperti tautan biasa.
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                      e.preventDefault();
                      isiDenganContoh(q);
                    }}
                    onPointerEnter={(e) => {
                      if (e.pointerType !== "mouse" || kolom.current?.value) return;
                      setPetunjuk(q);
                      intip.cari(q);
                    }}
                    onPointerLeave={() => {
                      setPetunjuk(contoh[0]);
                      intip.bersih();
                    }}
                  >
                    {q}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <HeroPeta
        tur={tur}
        ikonSektor={ikonSektor}
        sorotan={hasil?.data ?? intip.hasil?.data ?? null}
        label={t("peta", { n: KECAMATAN_PETA.length })}
      />
      {kaki}
    </>
  );
}
