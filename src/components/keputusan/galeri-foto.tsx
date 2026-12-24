"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { isSvg } from "@/components/site/container";
import { isi } from "@/lib/teks";

type Foto = { id: number; url: string; alt: string };

const tanpaOptimasi = (url: string) => isSvg(url) || url.startsWith("/api/uploads/");

/** Foto utama; baris foto kecil hanya ada bila fotonya lebih dari satu. */
export function GaleriFoto({ foto }: { foto: Foto[] }) {
  const t = useTranslations("keputusan.detail");
  const [ke, setKe] = useState(0);
  const kini = foto[ke] ?? foto[0];

  return (
    <>
      <div className="detail-foto">
        <Image
          key={kini.url}
          src={kini.url}
          alt={kini.alt}
          fill
          loading="eager"
          fetchPriority="high"
          sizes="(width >= 900px) 60vw, 100vw"
          unoptimized={tanpaOptimasi(kini.url)}
        />
      </div>
      {foto.length > 1 ? (
        <div className="detail-foto-kecil perlu-js" role="group" aria-label={t("pilihFoto")}>
          {foto.map((f, i) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={i === ke}
              aria-label={isi(t.raw("foto"), { n: i + 1 })}
              onClick={() => setKe(i)}
            >
              <Image src={f.url} alt="" fill sizes="140px" unoptimized={tanpaOptimasi(f.url)} />
            </button>
          ))}
        </div>
      ) : null}
    </>
  );
}
