"use client";

import { useEffect, useRef } from "react";
import { useGerak } from "@/components/site/gerak";

type Tahap = { key: string; judul: string; ket: string };

/**
 * Garis empat tahap yang terisi mengikuti scroll: mulai saat bagian atasnya di 80% layar,
 * selesai saat bagian bawahnya di 60%. Dari server (dan tanpa JavaScript) tampil penuh.
 */
export function GarisKemajuan({
  latar,
  kepala,
  tahap,
  kaki,
}: {
  latar: React.ReactNode;
  kepala: React.ReactNode;
  tahap: Tahap[];
  kaki: React.ReactNode;
}) {
  const wadah = useRef<HTMLDivElement>(null);
  const garis = useRef<HTMLDivElement>(null);
  const gerak = useGerak();

  useEffect(() => {
    const el = wadah.current;
    const g = garis.current;
    if (!el || !g || gerak === "mati") return;
    const butir = [...g.querySelectorAll("li")];

    const tujuan = () => {
      const r = g.getBoundingClientRect();
      const p = (innerHeight * 0.8 - r.top) / (r.height + innerHeight * 0.2);
      return Math.min(1, Math.max(0, p));
    };
    const terapkan = (p: number) => {
      el.style.setProperty("--p", p.toFixed(4));
      butir.forEach((li, i) => {
        li.toggleAttribute("data-lewat", i === 0 || p >= i / (butir.length - 1) - 0.03);
      });
    };

    let kini = tujuan();
    let bingkai = 0;
    let diLayar = false;
    const putar = () => {
      bingkai = 0;
      const beda = tujuan() - kini;
      if (!diLayar || Math.abs(beda) < 0.0004) return; // tidur sampai halaman digulir lagi
      kini += beda * 0.09;
      terapkan(kini);
      bingkai = requestAnimationFrame(putar);
    };
    const bangun = () => {
      if (diLayar && !bingkai) bingkai = requestAnimationFrame(putar);
    };
    const io = new IntersectionObserver(([e]) => {
      diLayar = e.isIntersecting;
      bangun();
    });
    terapkan(kini);
    io.observe(el);
    addEventListener("scroll", bangun, { passive: true });
    addEventListener("resize", bangun);
    return () => {
      removeEventListener("scroll", bangun);
      removeEventListener("resize", bangun);
      io.disconnect();
      cancelAnimationFrame(bingkai);
      terapkan(1);
    };
  }, [gerak]);

  return (
    <div ref={wadah}>
      {latar}
      <div className="alur-isi">
        {kepala}
        <div ref={garis} className="alur-garis">
          <div className="alur-jalur" aria-hidden>
            <i />
          </div>
          <ol>
            {tahap.map((s) => (
              <li key={s.key} data-lewat="">
                <h3>{s.judul}</h3>
                <p>{s.ket}</p>
              </li>
            ))}
          </ol>
        </div>
        {kaki}
      </div>
    </div>
  );
}
