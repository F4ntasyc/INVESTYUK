"use client";

import { useMemo, useSyncExternalStore } from "react";

// Daftar id peluang yang akan dibandingkan, disimpan di localStorage. Kunci dan nama event
// tidak boleh berubah: pilihan pengunjung lama harus tetap terbaca.
const KEY = "investyuk:bandingkan";
const EVENT = "investyuk:bandingkan-berubah";
export const MAKS_BANDING = 3;

function bacaMentah(): string {
  try {
    return window.localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function urai(mentah: string): number[] {
  try {
    const nilai: unknown = JSON.parse(mentah);
    return Array.isArray(nilai)
      ? nilai.filter((v): v is number => Number.isInteger(v) && v > 0).slice(0, MAKS_BANDING)
      : [];
  } catch {
    return [];
  }
}

export const bacaBanding = () => urai(bacaMentah());

/** false bila penyimpanan browser diblokir. */
export function simpanBanding(ids: readonly number[]): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(ids.slice(0, MAKS_BANDING)));
    window.dispatchEvent(new Event(EVENT));
    return true;
  } catch {
    return false;
  }
}

function langganan(f: () => void) {
  window.addEventListener("storage", f);
  window.addEventListener(EVENT, f);
  return () => {
    window.removeEventListener("storage", f);
    window.removeEventListener(EVENT, f);
  };
}

export function usePilihanBanding(): number[] {
  const mentah = useSyncExternalStore(langganan, bacaMentah, () => "[]");
  return useMemo(() => urai(mentah), [mentah]);
}
