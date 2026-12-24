"use client";

import { useEffect, useRef } from "react";
import { Timbul } from "@/components/home/kecamatan-timbul";
import { useBolehGerak } from "@/components/home/pakai-terlihat";
import { BIDANG_PENUH } from "@/lib/peta/bidang";
import { KECAMATAN_PETA } from "@/lib/peta/kecamatan";
import { buatKendali, type Kendali } from "./kendali";

/** Gelombang timur ke barat: jarak antarkecamatan, lama terangkat, dan jeda antargelombang. */
const URUT_MS = 210;
const ANGKAT_MS = 820;
const JEDA_MS = 6000;
const DARI_TIMUR = [...KECAMATAN_PETA].sort((a, b) => b.tengah[0] - a.tengah[0]);

type Props = {
  /** Keterangan peta untuk pembaca layar. Isinya sendiri selalu tersedia sebagai teks di halaman. */
  label: string;
  /** Kecamatan yang diangkat; sisanya diredupkan. Null = semua sama. */
  nyala?: readonly string[] | null;
  /** Kecamatan yang didekati. Null = seluruh kabupaten. */
  fokus?: readonly string[] | null;
  /** Satu kecamatan yang ditunjuk, dari peta atau dari daftar di halaman. */
  sorot?: string | null;
  /** Baris kecil di bawah nama kecamatan, per slug. */
  keterangan?: Readonly<Record<string, string>>;
  /** Gelombang berulang; null atau tidak diisi = diam. */
  ombak?: readonly string[] | "semua" | null;
  /** Kecamatan yang dipilih pengunjung: diberi garis tepi. */
  terpilih?: readonly string[];
  /** Tanpa nama kecamatan, bila titik di atasnya sudah memakai tempatnya. */
  tanpaNama?: boolean;
  /** "datar": semua kecamatan sama tinggi, untuk peta dengan jalan dan pin. */
  gaya?: "timbul" | "datar";
  onSorot?: (slug: string | null) => void;
  onPilih?: (slug: string) => void;
  /** Klik di laut. */
  onLuar?: () => void;
  /** Dipanggil tiap kali bidang pandang berubah. */
  onPindah?: () => void;
  /** Lapisan SVG di antara daratan dan label (jalan, rute kapal). */
  lapisan?: React.ReactNode;
  /** Lapisan HTML di atas peta (pin); letaknya memakai kelas .peta-titik. */
  children?: React.ReactNode;
};

const kecamatanDari = (e: React.SyntheticEvent) =>
  (e.target as Element).closest<SVGGElement>("[data-kec]")?.dataset.kec ?? null;

/** Peta fiktif Kabupaten ABC yang dipakai semua halaman jelajah. Mengisi penuh induknya. */
export function PetaHidup({
  label,
  nyala = null,
  fokus = null,
  sorot = null,
  keterangan,
  ombak = null,
  terpilih,
  tanpaNama = false,
  gaya = "timbul",
  onSorot,
  onPilih,
  onLuar,
  onPindah,
  lapisan,
  children,
}: Props) {
  const wadahRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const kendaliRef = useRef<Kendali | null>(null);
  const pindahRef = useRef(onPindah);
  const boleh = useBolehGerak(wadahRef, 0.2);
  const kunciFokus = fokus?.join() ?? "";
  const kunciOmbak = typeof ombak === "string" ? ombak : (ombak?.join() ?? "");

  useEffect(() => {
    pindahRef.current = onPindah;
  }, [onPindah]);

  useEffect(() => {
    if (!wadahRef.current || !svgRef.current) return;
    const kendali = buatKendali(wadahRef.current, svgRef.current, () => pindahRef.current?.());
    kendaliRef.current = kendali;
    return () => {
      kendali.hancur();
      kendaliRef.current = null;
    };
  }, []);

  useEffect(() => kendaliRef.current?.gerak(boleh), [boleh]);

  useEffect(() => {
    kendaliRef.current?.tuju(kunciFokus ? kunciFokus.split(",") : null);
  }, [kunciFokus]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!boleh || !kunciOmbak || !svg) return;
    const ikut = DARI_TIMUR.filter(
      (k) => kunciOmbak === "semua" || kunciOmbak.split(",").includes(k.slug),
    ).flatMap((k) => svg.querySelector(`[data-kec="${k.slug}"]`) ?? []);
    const jam = new Set<ReturnType<typeof setTimeout>>();
    const nanti = (ms: number, f: () => void) => {
      const t = setTimeout(() => {
        jam.delete(t);
        f();
      }, ms);
      jam.add(t);
    };
    const jalan = () => {
      ikut.forEach((g, i) => {
        nanti(i * URUT_MS, () => g.setAttribute("data-ombak", ""));
        nanti(i * URUT_MS + ANGKAT_MS, () => g.removeAttribute("data-ombak"));
      });
      nanti((ikut.length - 1) * URUT_MS + ANGKAT_MS + JEDA_MS, jalan);
    };
    nanti(700, jalan);
    return () => {
      jam.forEach(clearTimeout);
      ikut.forEach((g) => g.removeAttribute("data-ombak"));
    };
  }, [boleh, kunciOmbak]);

  const status = (slug: string) => ({
    "data-nyala": nyala?.includes(slug) ? "" : undefined,
    "data-redup": nyala && !nyala.includes(slug) ? "" : undefined,
  });

  return (
    <div ref={wadahRef} className="peta" data-gaya={gaya}>
      <svg
        ref={svgRef}
        viewBox={BIDANG_PENUH.join(" ")}
        role="img"
        aria-label={label}
        data-klik={onPilih ? "" : undefined}
        onPointerMove={(e) => {
          if (e.pointerType === "mouse") onSorot?.(kecamatanDari(e));
        }}
        onPointerLeave={() => onSorot?.(null)}
        onClick={(e) => {
          const slug = kecamatanDari(e);
          if (slug) onPilih?.(slug);
          else onLuar?.();
        }}
      >
        {KECAMATAN_PETA.map(({ slug }) => (
          <g
            key={slug}
            className="timbul"
            data-kec={slug}
            data-sorot={sorot === slug ? "" : undefined}
            data-terpilih={terpilih?.includes(slug) ? "" : undefined}
            {...status(slug)}
          >
            <Timbul slug={slug} />
          </g>
        ))}
        {lapisan}
        {tanpaNama ? null : (
          <g className="peta-label" aria-hidden="true">
            {KECAMATAN_PETA.map(({ slug, nama, tengah: [x, y] }) => {
              const [awal, ...sisa] = nama.split(" ");
              return (
                <text key={slug} x={x} y={y} {...status(slug)}>
                  <tspan x={x} dy="-.4em">
                    {awal}
                  </tspan>
                  <tspan x={x} dy="1.08em">
                    {sisa.join(" ")}
                  </tspan>
                  {keterangan?.[slug] ? (
                    <tspan className="peta-ket" x={x} dy="1.45em">
                      {keterangan[slug]}
                    </tspan>
                  ) : null}
                </text>
              );
            })}
          </g>
        )}
      </svg>
      {children ? <div className="peta-lapis">{children}</div> : null}
    </div>
  );
}
