"use client";

import { useEffect, useRef, useState } from "react";
import { bacaGerak } from "@/components/site/gerak";
import { PetaHidup } from "@/components/peta/peta-hidup";

type Wilayah = {
  /** "" untuk seluruh kabupaten. */
  kunci: string;
  teks: string;
  kecamatan: string[];
};

const slugDari = (e: React.SyntheticEvent) =>
  (e.target as Element).closest<HTMLElement>("[data-kec]")?.dataset.kec ?? null;

/**
 * Teks wilayah di kiri (dari server) dan peta yang menempel di kanan. Peta mendekat ke wilayah
 * yang sedang dibaca; baris kecamatan dan petanya saling menyala.
 */
export function PanggungWilayah({
  wilayah,
  labelPeta,
  labelPilih,
  keterangan,
  children,
}: {
  wilayah: Wilayah[];
  labelPeta: string;
  labelPilih: string;
  keterangan: Record<string, string>;
  /** Satu elemen [data-wilayah] ber-id "wilayah-<kunci>" untuk tiap wilayah, berurutan. */
  children: React.ReactNode;
}) {
  const teksRef = useRef<HTMLDivElement>(null);
  const [kini, setKini] = useState("");
  const [sorot, setSorot] = useState<string | null>(null);
  const dekat = wilayah.find((w) => w.kunci === kini && w.kunci);

  // Yang sedang dibaca = bagian yang memotong satu garis mendatar di layar.
  useEffect(() => {
    const el = teksRef.current;
    if (!el) return;
    const garis = window.innerWidth < 900 ? 62 : 55;
    const io = new IntersectionObserver(
      (semua) => {
        const masuk = semua.find((e) => e.isIntersecting);
        if (masuk) setKini((masuk.target as HTMLElement).dataset.wilayah ?? "");
      },
      { rootMargin: `-${garis}% 0px -${99 - garis}% 0px` },
    );
    el.querySelectorAll("[data-wilayah]").forEach((b) => io.observe(b));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const baris = sorot && teksRef.current?.querySelector(`[data-kec="${sorot}"]`);
    if (!baris) return;
    baris.setAttribute("data-sorot", "");
    return () => baris.removeAttribute("data-sorot");
  }, [sorot]);

  const ke = (kunci: string) => {
    const behavior = bacaGerak() === "mati" ? "instant" : "smooth";
    if (kunci) document.getElementById(`wilayah-${kunci}`)?.scrollIntoView({ behavior });
    else window.scrollTo({ top: 0, behavior });
  };

  return (
    <div className="panggung">
      <div
        ref={teksRef}
        className="panggung-teks"
        onPointerOver={(e) => {
          if (e.pointerType === "mouse") setSorot(slugDari(e));
        }}
        onPointerLeave={() => setSorot(null)}
        onFocus={(e) => setSorot(slugDari(e))}
        onBlur={() => setSorot(null)}
      >
        {children}
      </div>
      <div className="panggung-peta">
        <div className="panggung-lekat">
          <PetaHidup
            label={labelPeta}
            nyala={dekat?.kecamatan ?? null}
            fokus={dekat?.kecamatan ?? null}
            sorot={sorot}
            keterangan={keterangan}
            ombak={dekat ? null : "semua"}
            onSorot={setSorot}
            onPilih={(slug) =>
              ke(wilayah.find((w) => w.kunci && w.kecamatan.includes(slug))?.kunci ?? "")
            }
          />
          <nav className="segmen" aria-label={labelPilih}>
            {wilayah.map((w) => (
              <a
                key={w.kunci}
                href={w.kunci ? `#wilayah-${w.kunci}` : "#main"}
                aria-current={w.kunci === kini ? "true" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  ke(w.kunci);
                }}
              >
                {w.teks}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </div>
  );
}
