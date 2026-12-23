"use client";

import { useSyncExternalStore } from "react";

export type Gerak = "nyala" | "mati";

export const KUNCI_GERAK = "investyuk-gerak";

const pendengar = new Set<() => void>();
// Dipakai juga saat localStorage diblokir: pilihan tetap berlaku selama tab terbuka.
let nilai: Gerak | null = null;

function bacaSimpanan(): Gerak {
  try {
    return localStorage.getItem(KUNCI_GERAK) === "mati" ? "mati" : "nyala";
  } catch {
    return "nyala";
  }
}

export function bacaGerak(): Gerak {
  nilai ??= bacaSimpanan();
  return nilai;
}

export function pasangAtributGerak() {
  document.documentElement.dataset.gerak = bacaGerak();
}

export function setGerak(baru: Gerak) {
  nilai = baru;
  try {
    localStorage.setItem(KUNCI_GERAK, baru);
  } catch {
    // Penyimpanan diblokir: cukup di memori.
  }
  pasangAtributGerak();
  pendengar.forEach((f) => f());
}

function langganan(f: () => void) {
  // Tab lain mengubah pilihan.
  const dariTabLain = (e: StorageEvent) => {
    if (e.key !== KUNCI_GERAK && e.key !== null) return;
    nilai = bacaSimpanan();
    pasangAtributGerak();
    f();
  };
  pendengar.add(f);
  window.addEventListener("storage", dariTabLain);
  return () => {
    pendengar.delete(f);
    window.removeEventListener("storage", dariTabLain);
  };
}

/** Animasi menyala secara bawaan; hanya berubah lewat tautan di footer. */
export function useGerak(): Gerak {
  return useSyncExternalStore(langganan, bacaGerak, () => "nyala" as const);
}
