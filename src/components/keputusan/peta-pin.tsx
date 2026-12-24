"use client";

import { Anchor } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { JalanPeta, letakTitik } from "@/components/peta/jalan-peta";
import { PetaHidup } from "@/components/peta/peta-hidup";
import { PELABUHAN, type Titik } from "@/lib/peta/pin";

/**
 * Peta kecil dengan pin tetap. Mulai dari seluruh kabupaten, lalu mendekat ke `fokus` saat
 * pertama terlihat.
 */
export function PetaPin({
  label,
  fokus,
  pin,
  pelabuhan,
}: {
  label: string;
  fokus: string[];
  pin: { kunci: number; titik: Titik; isi: React.ReactNode }[];
  /** Pelabuhan yang ditulis namanya; tidak diisi = pelabuhan tidak digambar. */
  pelabuhan?: string | null;
}) {
  const wadah = useRef<HTMLDivElement>(null);
  const [dekat, setDekat] = useState(false);

  useEffect(() => {
    if (!wadah.current) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setDekat(true);
        io.disconnect();
      },
      { threshold: 0.35 },
    );
    io.observe(wadah.current);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wadah} className="peta-lokasi">
      <PetaHidup
        label={label}
        gaya="datar"
        nyala={fokus}
        fokus={dekat ? fokus : null}
        lapisan={<JalanPeta />}
      >
        {pelabuhan === undefined
          ? null
          : PELABUHAN.map((p) => (
              <span
                key={p.nama}
                className="peta-titik pelabuhan"
                style={letakTitik(p.titik)}
                aria-hidden="true"
              >
                <i>
                  <Anchor />
                </i>
                {p.nama === pelabuhan ? <span>{p.nama}</span> : null}
              </span>
            ))}
        {pin.map((p) => (
          <span
            key={p.kunci}
            className="peta-titik pin"
            data-aktif=""
            style={letakTitik(p.titik)}
            aria-hidden="true"
          >
            {p.isi}
          </span>
        ))}
      </PetaHidup>
    </div>
  );
}
