"use client";

import { useEffect, useRef } from "react";
import { bacaGerak } from "./gerak";

const LAMA_MS = 1300;

/**
 * Penulis angka sementara dengan bentuk yang sama seperti angka akhirnya: "7.855" atau "2,98".
 * Pemisah yang diikuti satu atau dua digit terakhir adalah desimal, sisanya pemisah ribuan.
 */
export function penulisAngka(akhir: string) {
  const desimal = /([.,])(\d{1,2})$/.exec(akhir);
  const bulat = desimal ? akhir.slice(0, desimal.index) : akhir;
  const ribuan = /[.,]/.exec(bulat)?.[0] ?? "";
  const digit = desimal?.[2].length ?? 0;
  const nilai = Number(bulat.replace(/[.,]/g, "") + (desimal ? `.${desimal[2]}` : ""));
  return (bagian: number) => {
    const [a, b] = (nilai * bagian).toFixed(digit).split(".");
    const utuh = ribuan ? a.replace(/\B(?=(\d{3})+$)/g, ribuan) : a;
    return b ? `${utuh}${desimal![1]}${b}` : utuh;
  };
}

/** Menghitung naik sekali, saat pertama terlihat. HTML server sudah berisi angka akhir. */
export function AngkaNaik({ teks }: { teks: string }) {
  const el = useRef<HTMLElement>(null);

  useEffect(() => {
    const b = el.current;
    if (!b) return;
    const tulis = penulisAngka(teks);
    let bingkai = 0;
    let siap = false;
    const io = new IntersectionObserver(
      ([e]) => {
        if (bacaGerak() === "mati") {
          b.textContent = teks;
          return;
        }
        if (!e.isIntersecting) {
          // Dinolkan selama di luar layar, jadi tidak ada angka yang melompat di depan mata.
          b.textContent = tulis(0);
          siap = true;
          return;
        }
        io.disconnect();
        if (!siap) return; // sudah terlihat sejak awal: biarkan angka akhirnya
        const mulai = performance.now();
        const putar = (kini: number) => {
          const p = Math.min(1, Math.max(0, (kini - mulai) / LAMA_MS));
          const selesai = p === 1 || bacaGerak() === "mati";
          b.textContent = selesai ? teks : tulis(1 - (1 - p) ** 4);
          if (!selesai) bingkai = requestAnimationFrame(putar);
        };
        bingkai = requestAnimationFrame(putar);
      },
      { threshold: 0.4 },
    );
    io.observe(b);
    return () => {
      io.disconnect();
      cancelAnimationFrame(bingkai);
      b.textContent = teks;
    };
  }, [teks]);

  return <b ref={el}>{teks}</b>;
}
