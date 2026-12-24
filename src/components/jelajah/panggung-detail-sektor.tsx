"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { PetaHidup } from "@/components/peta/peta-hidup";
import { isi } from "@/lib/teks";

type Kecamatan = { slug: string; nama: string; jumlah: number; teks: string };

/** Daftar peluang satu sektor dengan saringan kecamatan; peta di kanan mengikutinya. */
export function PanggungDetailSektor({
  kecamatan,
  baris,
  labelPeta,
  atas,
  bawah,
}: {
  kecamatan: Kecamatan[];
  /** Isi tiap baris dirender di server. */
  baris: { id: number; kecamatan: string; isi: React.ReactNode }[];
  labelPeta: string;
  atas: React.ReactNode;
  bawah: React.ReactNode;
}) {
  const t = useTranslations("jelajah.sektor");
  const [saring, setSaring] = useState<string | null>(null);
  const [sorot, setSorot] = useState<string | null>(null);
  const semua = kecamatan.map((k) => k.slug);
  const nyala = saring ? [saring] : semua;
  const tampil = saring ? baris.filter((b) => b.kecamatan === saring).length : baris.length;

  return (
    <div className="panggung panggung-detail">
      <div className="panggung-teks">
        {atas}
        <section aria-labelledby="daftar-judul">
          <h2 id="daftar-judul">{t("daftar")}</h2>
          {kecamatan.length > 1 ? (
            <div className="saring-kecamatan" role="group" aria-label={t("saring")}>
              <button type="button" aria-pressed={!saring} onClick={() => setSaring(null)}>
                {t("semua")}
              </button>
              {kecamatan.map((k) => (
                <button
                  key={k.slug}
                  type="button"
                  aria-pressed={saring === k.slug}
                  onClick={() => setSaring(k.slug)}
                >
                  {k.nama} <b>{k.jumlah}</b>
                </button>
              ))}
            </div>
          ) : null}
          <p className="sr-only" role="status">
            {saring ? isi(t.raw("ditampilkan") as string, { n: tampil }) : ""}
          </p>
          <ul className="baris-peluang">
            {baris.map((b) => (
              <li
                key={b.id}
                hidden={saring !== null && b.kecamatan !== saring}
                data-sorot={sorot === b.kecamatan ? "" : undefined}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") setSorot(b.kecamatan);
                }}
                onPointerLeave={() => setSorot(null)}
                onFocus={() => setSorot(b.kecamatan)}
                onBlur={() => setSorot(null)}
              >
                {b.isi}
              </li>
            ))}
          </ul>
        </section>
        {bawah}
      </div>
      <div className="panggung-peta">
        <div className="panggung-lekat">
          <PetaHidup
            label={labelPeta}
            nyala={nyala}
            fokus={nyala}
            sorot={sorot && nyala.includes(sorot) ? sorot : null}
            keterangan={Object.fromEntries(kecamatan.map((k) => [k.slug, k.teks]))}
            ombak={saring ? null : semua}
            onSorot={setSorot}
            onPilih={(slug) => {
              if (semua.length > 1 && semua.includes(slug)) setSaring(saring === slug ? null : slug);
            }}
          />
        </div>
      </div>
    </div>
  );
}
