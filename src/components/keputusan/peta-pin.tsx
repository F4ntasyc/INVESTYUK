"use client";

import { Anchor } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { JalanPeta, letakTitik } from "@/components/peta/jalan-peta";
import { PetaHidup } from "@/components/peta/peta-hidup";
import { geserNama } from "@/lib/peta/geser-nama";
import { PELABUHAN, type Titik } from "@/lib/peta/pin";

/** Badan pin terhadap ujungnya, dalam px (lihat .pin[data-aktif] di peta.css). */
const BADAN_PIN = { x: -23, y: -46, w: 46, h: 48 };
/** Tinggi permukaan kecamatan: --atas di peta.css. */
const ATAS = 13.8;
/** Nama dirapikan setelah peta diam, bukan di setiap bingkai. */
const TUNGGU_MS = 120;

/** Menggeser nama kecamatan (--gx, --gy dalam satuan peta) dari bawah pin. */
function rapikanNama(peta: HTMLElement, pin: Titik[]) {
  const ukuran = (nama: string) => parseFloat(peta.style.getPropertyValue(nama));
  const [x0, y0, k, huruf] = ["--x0", "--y0", "--k", "--huruf"].map(ukuran);
  if (!k || !huruf) return;
  const teks = [...peta.querySelectorAll<SVGTextElement>(".peta-label text")];
  const geser = geserNama(
    teks.map((el) => {
      const b = el.getBBox();
      const y = b.y - 1.32 * huruf - ATAS; // sama dengan transform .peta-label gaya datar
      return { x: (b.x - x0) * k - 3, y: (y - y0) * k, w: b.width * k + 6, h: b.height * k };
    }),
    pin.map(([x, y]) => ({
      ...BADAN_PIN,
      x: (x - x0) * k + BADAN_PIN.x,
      y: (y - ATAS - y0) * k + BADAN_PIN.y,
    })),
  );
  teks.forEach((el, i) => {
    el.style.setProperty("--gx", `${(geser[i].dx / k).toFixed(1)}px`);
    el.style.setProperty("--gy", `${(geser[i].dy / k).toFixed(1)}px`);
  });
}

/**
 * Peta kecil dengan pin tetap. Mulai dari seluruh kabupaten, lalu mendekat ke `fokus` saat
 * pertama terlihat.
 */
export function PetaPin({
  label,
  fokus,
  pin,
  pelabuhan,
  hindariNama = false,
}: {
  label: string;
  fokus: string[];
  pin: { kunci: number; titik: Titik; isi: React.ReactNode }[];
  /** Pelabuhan yang ditulis namanya; tidak diisi = pelabuhan tidak digambar. */
  pelabuhan?: string | null;
  /** Geser nama kecamatan yang tertutup pin. */
  hindariNama?: boolean;
}) {
  const wadah = useRef<HTMLDivElement>(null);
  const [dekat, setDekat] = useState(false);
  const jam = useRef<ReturnType<typeof setTimeout>>(undefined);

  const saatPindah = useCallback(() => {
    clearTimeout(jam.current);
    jam.current = setTimeout(() => {
      const peta = wadah.current?.querySelector<HTMLElement>(".peta");
      if (peta) rapikanNama(peta, pin.map((p) => p.titik));
    }, TUNGGU_MS);
  }, [pin]);

  useEffect(() => {
    if (!hindariNama) return;
    saatPindah(); // pinnya berubah tanpa petanya bergerak
    return () => clearTimeout(jam.current);
  }, [hindariNama, saatPindah]);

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
    <div ref={wadah} className="peta-lokasi" data-hindari={hindariNama ? "" : undefined}>
      <PetaHidup
        label={label}
        gaya="datar"
        nyala={fokus}
        fokus={dekat ? fokus : null}
        lapisan={<JalanPeta />}
        onPindah={hindariNama ? saatPindah : undefined}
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
