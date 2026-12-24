"use client";

import { useEffect, useRef, useState } from "react";
import { useGerak } from "@/components/site/gerak";

/**
 * Nomor besar yang mengikuti langkah yang sedang dibaca, dan garis yang terisi sampai ke
 * sana. `children` adalah <ol> dari server; tanpa JavaScript daftarnya tetap lengkap.
 */
export function PanggungLangkah({
  nomor,
  dari,
  children,
}: {
  nomor: number[];
  /** "dari 7 langkah" */
  dari: string;
  children: React.ReactNode;
}) {
  const wadah = useRef<HTMLDivElement>(null);
  const [ke, setKe] = useState(0);
  const gerak = useGerak();

  useEffect(() => {
    const el = wadah.current;
    if (!el) return;
    const butir = [...el.querySelectorAll<HTMLElement>("ol > li")];
    if (butir.length === 0) return;
    let kini = -1;
    let bingkai = 0;
    let diLayar = false;

    /** Membaca letak langkah; mengembalikan bagian garis yang seharusnya terisi. */
    const ukur = () => {
      const y = innerHeight * 0.5;
      const atas = butir.map((li) => li.getBoundingClientRect().top);
      const i = Math.max(0, atas.findLastIndex((a) => a < y));
      const jarak = atas.at(-1)! - atas[0];
      butir.forEach((li, n) => {
        li.toggleAttribute("data-lewat", n <= i);
        li.toggleAttribute("data-kini", n === i);
      });
      setKe(i);
      return jarak ? Math.min(1, Math.max(0, (y - atas[0]) / jarak)) : 1;
    };
    const putar = () => {
      bingkai = 0;
      if (!diLayar) return;
      const tujuan = ukur();
      const beda = tujuan - kini;
      const sampai = gerak === "mati" || kini < 0 || Math.abs(beda) < 0.0008;
      kini = sampai ? tujuan : kini + beda * 0.12;
      el.style.setProperty("--p", kini.toFixed(4));
      // Tidur sampai halaman digulir lagi.
      if (!sampai) bingkai = requestAnimationFrame(putar);
    };
    const bangun = () => {
      if (diLayar && !bingkai) bingkai = requestAnimationFrame(putar);
    };
    const io = new IntersectionObserver(([e]) => {
      diLayar = e.isIntersecting;
      bangun();
    });
    io.observe(el);
    addEventListener("scroll", bangun, { passive: true });
    addEventListener("resize", bangun);
    return () => {
      removeEventListener("scroll", bangun);
      removeEventListener("resize", bangun);
      io.disconnect();
      cancelAnimationFrame(bingkai);
    };
  }, [gerak]);

  return (
    <div ref={wadah} className="langkah">
      <div className="langkah-nomor perlu-js" aria-hidden="true">
        <div>
          <p>
            <span key={ke}>{nomor[ke]}</span>
          </p>
          <small>{dari}</small>
          <i>
            <b />
          </i>
        </div>
      </div>
      {children}
    </div>
  );
}
