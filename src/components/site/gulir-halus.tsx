"use client";

import Lenis from "lenis";
import { useEffect } from "react";
import { useGerak } from "./gerak";

// Area yang punya scroll sendiri: menu HP & panel navbar, serta dropdown/dialog Radix.
const AREA_SENDIRI =
  "[data-lenis-prevent],[role=menu],[role=listbox],[role=dialog],.leaflet-container";

/** Scroll halus Lenis, hanya dipasang di Beranda. Hancur saat halaman ditinggalkan. */
export function GulirHalus() {
  const gerak = useGerak();

  useEffect(() => {
    if (gerak === "mati") return;

    const lenis = new Lenis({
      lerp: 0.085,
      wheelMultiplier: 1,
      prevent: (node) => node.closest?.(AREA_SENDIRI) != null,
    });
    let bingkai = requestAnimationFrame(function putar(waktu) {
      lenis.raf(waktu);
      bingkai = requestAnimationFrame(putar);
    });

    // Berhenti selama scroll halaman dikunci: menu HP (data-terkunci di <html>)
    // atau dropdown/dialog Radix (data-scroll-locked di <body>).
    const { documentElement: html, body } = document;
    const cocokkan = () => {
      const terkunci = "terkunci" in html.dataset || "scrollLocked" in body.dataset;
      if (terkunci === lenis.isStopped) return;
      if (terkunci) lenis.stop();
      else lenis.start();
    };
    const pengamat = new MutationObserver(cocokkan);
    pengamat.observe(html, { attributeFilter: ["data-terkunci"] });
    pengamat.observe(body, { attributeFilter: ["data-scroll-locked"] });
    cocokkan();

    return () => {
      pengamat.disconnect();
      cancelAnimationFrame(bingkai);
      lenis.stop(); // tanpa ini, timer Lenis memasang lagi kelasnya di <html> setelah destroy
      lenis.destroy();
    };
  }, [gerak]);

  return null;
}
