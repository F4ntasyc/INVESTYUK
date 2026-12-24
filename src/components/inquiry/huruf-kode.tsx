"use client";

import { Fragment, useEffect, useRef } from "react";
import { bacaGerak } from "@/components/site/gerak";

const HURUF = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const MULAI_MS = 450;
const JARAK_MS = 85;
const GANTI_MS = 45;

/** Kode tracking yang hurufnya berhenti satu per satu dari kiri. Hanya untuk mata. */
export function HurufKode({ kode }: { kode: string }) {
  const wadah = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!wadah.current || bacaGerak() === "mati") return;
    const huruf = [...wadah.current.querySelectorAll<HTMLElement>("i[data-acak]")].map(
      (el) => ({ el, asli: el.textContent ?? "" }),
    );
    const mulai = performance.now();
    let bingkai = 0;
    let terakhir = 0;
    const selesai = () =>
      huruf.forEach(({ el, asli }) => {
        el.textContent = asli;
        el.dataset.acak = "";
      });
    const putar = (kini: number) => {
      const lewat = kini - mulai;
      if (bacaGerak() === "mati" || lewat >= MULAI_MS + huruf.length * JARAK_MS) {
        selesai();
        return;
      }
      if (kini - terakhir >= GANTI_MS) {
        terakhir = kini;
        huruf.forEach(({ el, asli }, i) => {
          const jalan = lewat < MULAI_MS + i * JARAK_MS;
          el.dataset.acak = jalan ? "jalan" : "";
          el.textContent = jalan ? HURUF[Math.floor(Math.random() * HURUF.length)] : asli;
        });
      }
      bingkai = requestAnimationFrame(putar);
    };
    bingkai = requestAnimationFrame(putar);
    return () => {
      cancelAnimationFrame(bingkai);
      selesai();
    };
  }, [kode]);

  // "INV-" diam; kelompoknya boleh turun baris di layar sempit.
  return (
    <span ref={wadah} aria-hidden="true">
      {kode.split(/(?<=-)/).map((kelompok, k) => (
        <Fragment key={k}>
          <span>
            {[...kelompok].map((h, i) => (
              <i key={i} data-acak={k > 0 && h !== "-" ? "" : undefined}>
                {h}
              </i>
            ))}
          </span>
          <wbr />
        </Fragment>
      ))}
    </span>
  );
}
