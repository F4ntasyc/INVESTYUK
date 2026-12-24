"use client";

import Lenis from "lenis";
import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "@/i18n/navigation";
import { useGerak } from "./gerak";

// Bagian yang menggulir isinya sendiri: menu, panel dan dropdown filter, daftar di sebelah peta,
// hasil pencarian, dropdown/dialog Radix, dan isian teks panjang.
const AREA_SENDIRI =
  "[data-lenis-prevent],[role=menu],[role=listbox],[role=dialog],textarea,select";

/** Halaman akun dan dashboard memakai scroll biasa. */
const TANPA_HALUS =
  /^\/(dashboard|akun|masuk|daftar|lupa-password|reset-password|verifikasi-email)(\/|$)/;

/**
 * Scroll halus Lenis untuk halaman publik, dipasang sekali di layout dan hanya untuk
 * mouse/touchpad: layar sentuh sudah punya scroll halus sendiri. Putarannya hanya berjalan
 * selama halaman bergerak.
 */
export function GulirHalus() {
  const gerak = useGerak();
  const alamat = usePathname();
  const nyala = gerak !== "mati" && !TANPA_HALUS.test(alamat);
  const berhenti = useRef<(() => void) | null>(null);

  // Sisa gerakan halaman lama dibuang sebelum Next.js mengatur posisi halaman baru.
  useLayoutEffect(() => () => berhenti.current?.(), [alamat]);

  useEffect(() => {
    if (!nyala || !matchMedia("(any-pointer: fine)").matches) return;

    const lenis = new Lenis({
      lerp: 0.085,
      wheelMultiplier: 1,
      prevent: (node) => node.closest?.(AREA_SENDIRI) != null,
    });
    let bingkai = 0;
    const putar = (waktu: number) => {
      lenis.raf(waktu);
      bingkai = lenis.isScrolling === "smooth" ? requestAnimationFrame(putar) : 0;
    };
    // Setiap roda mouse membangunkan putaran; saat bingkainya jalan, Lenis sudah punya tujuan.
    const bangun = () => {
      if (bingkai) return;
      lenis.time = 0; // tanpa ini, lama tidur dihitung sebagai satu bingkai
      bingkai = requestAnimationFrame(putar);
    };
    lenis.on("virtual-scroll", bangun);

    // Klik, tombol keyboard, dan tombol kembali bisa memindahkan halaman (tautan #, Home, posisi
    // lama). Sisa gerakan roda dihentikan di tempat supaya tidak menariknya balik.
    const diam = () => {
      if (lenis.isScrolling !== "smooth") return;
      lenis.stop();
      lenis.start();
    };
    berhenti.current = diam;
    const peristiwa = ["pointerdown", "keydown", "popstate"] as const;
    peristiwa.forEach((p) => window.addEventListener(p, diam, { capture: true }));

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
      berhenti.current = null;
      peristiwa.forEach((p) => window.removeEventListener(p, diam, { capture: true }));
      pengamat.disconnect();
      cancelAnimationFrame(bingkai);
      lenis.stop(); // tanpa ini, timer Lenis memasang lagi kelasnya di <html> setelah destroy
      lenis.destroy();
    };
  }, [nyala]);

  return null;
}
