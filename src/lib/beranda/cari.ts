// Validasi dan bentuk balasan GET /api/cari (hasil langsung saat mengetik).
import { hasLocale } from "next-intl";
import { routing, type Locale } from "@/i18n/routing";

export const PANJANG_MIN = 2;
export const PANJANG_MAKS = 100;

export type HasilCari = {
  total: number;
  /** true bila tidak ada yang memuat kata kunci, jadi hanya filternya yang dipakai. */
  dilonggarkan: boolean;
  /** Filter yang terdeteksi dari kalimat, sudah dalam bahasa pengguna. */
  chip: { key: string; label: string }[];
  /** null bila tidak ada kata yang dikoreksi. */
  koreksi: { dari: string; ke: string } | null;
  /** Hasil teratas, sebanyak parameter `jumlah`. */
  hasil: {
    id: number;
    slug: string;
    judul: string;
    foto: string;
    kecamatan: string;
    kecamatanSlug: string;
    sektor: string;
    sektorSlug: string;
    nilai: string;
  }[];
  /** Kecamatan dari semua peluang yang cocok. */
  kecamatan: string[];
};

/** Banyaknya hasil yang diminta; bawaannya tiga. */
export function bacaJumlah(params: URLSearchParams): number {
  const n = Number(params.get("jumlah"));
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : 3;
}

export type KueriCari = { ok: true; q: string; locale: Locale } | { ok: false; galat: "q" | "locale" };

export function validasiCari(params: URLSearchParams): KueriCari {
  const q = (params.get("q") ?? "").replace(/\s+/g, " ").trim();
  if (q.length < PANJANG_MIN || q.length > PANJANG_MAKS) return { ok: false, galat: "q" };
  const locale = params.get("locale");
  if (!hasLocale(routing.locales, locale)) return { ok: false, galat: "locale" };
  return { ok: true, q, locale };
}
