"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Daftar isi yang menandai bagian yang sedang dibaca. Tanpa JavaScript tetap berupa tautan
 * biasa. `kemajuan` = id elemen yang dibaca, untuk garis kemajuan di bawah navbar.
 */
export function DaftarIsi({
  judul,
  isi,
  kemajuan,
}: {
  judul: string;
  isi: { id: string; teks: string }[];
  kemajuan?: string;
}) {
  const [aktif, setAktif] = useState<string | undefined>(isi[0]?.id);
  const garis = useRef<HTMLElement>(null);
  const kunci = isi.map((b) => b.id).join("\n");

  useEffect(() => {
    let bingkai = 0;
    const hitung = () => {
      bingkai = 0;
      const batas = window.innerHeight * 0.35;
      const mentok =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const id = kunci.split("\n");
      const lewat = id.filter((b) => {
        const el = document.getElementById(b);
        return el && el.getBoundingClientRect().top <= batas;
      });
      setAktif(mentok ? id.at(-1) : (lewat.at(-1) ?? id[0]));

      const bacaan = kemajuan ? document.getElementById(kemajuan) : null;
      if (garis.current && bacaan) {
        const { top, height } = bacaan.getBoundingClientRect();
        // 0 di puncak halaman, 1 saat akhir tulisan masuk layar.
        const jarak = Math.max(1, top + window.scrollY + height - window.innerHeight);
        garis.current.style.transform = `scaleX(${Math.min(1, window.scrollY / jarak)})`;
      }
    };
    const minta = () => {
      bingkai ||= requestAnimationFrame(hitung);
    };
    minta();
    window.addEventListener("scroll", minta, { passive: true });
    window.addEventListener("resize", minta);
    return () => {
      cancelAnimationFrame(bingkai);
      window.removeEventListener("scroll", minta);
      window.removeEventListener("resize", minta);
    };
  }, [kunci, kemajuan]);

  return (
    <>
      {kemajuan ? (
        <div className="kemajuan" aria-hidden="true">
          <i ref={garis} />
        </div>
      ) : null}
      {isi.length > 0 ? (
        <nav className="daftar-isi" aria-label={judul}>
          <p aria-hidden="true">{judul}</p>
          <ol>
            {isi.map((b) => (
              <li key={b.id}>
                <a href={`#${b.id}`} aria-current={b.id === aktif ? "location" : undefined}>
                  {b.teks}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      ) : null}
    </>
  );
}
