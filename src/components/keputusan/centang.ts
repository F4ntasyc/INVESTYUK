"use client";

import { useSyncExternalStore } from "react";

// Dokumen yang sudah ditandai siap. Hanya ada di browser ini, tidak pernah dikirim ke server.
const KUNCI = "investyuk:syarat";
const MAKS = 300;
const KOSONG: readonly string[] = [];

const pendengar = new Set<() => void>();
// Dipakai juga saat localStorage diblokir: tanda tetap berlaku selama tab terbuka.
let nilai: readonly string[] | null = null;

function bacaSimpanan(): readonly string[] {
  try {
    const isi: unknown = JSON.parse(localStorage.getItem(KUNCI) ?? "[]");
    return Array.isArray(isi) ? isi.filter((v) => typeof v === "string").slice(-MAKS) : KOSONG;
  } catch {
    return KOSONG;
  }
}

const baca = () => (nilai ??= bacaSimpanan());

export function setCentang(kunci: string, nyala: boolean) {
  const lain = baca().filter((k) => k !== kunci);
  nilai = nyala ? [...lain, kunci].slice(-MAKS) : lain;
  try {
    localStorage.setItem(KUNCI, JSON.stringify(nilai));
  } catch {
    // Penyimpanan diblokir atau penuh: cukup di memori.
  }
  pendengar.forEach((f) => f());
}

function langganan(f: () => void) {
  const dariTabLain = (e: StorageEvent) => {
    if (e.key !== KUNCI && e.key !== null) return;
    nilai = bacaSimpanan();
    f();
  };
  pendengar.add(f);
  window.addEventListener("storage", dariTabLain);
  return () => {
    pendengar.delete(f);
    window.removeEventListener("storage", dariTabLain);
  };
}

export const useCentang = () => useSyncExternalStore(langganan, baca, () => KOSONG);
