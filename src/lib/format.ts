import type { Locale } from "@/i18n/routing";

const intlLocale: Record<Locale, string> = { id: "id-ID", en: "en-US" };

// Membuat Intl.NumberFormat jauh lebih mahal daripada memakainya, jadi cukup sekali per bahasa.
const pemformat = (opsi?: Intl.NumberFormatOptions) =>
  Object.fromEntries(
    Object.entries(intlLocale).map(([locale, tag]) => [locale, new Intl.NumberFormat(tag, opsi)]),
  ) as Record<Locale, Intl.NumberFormat>;
const angkaBiasa = pemformat();
const rupiah = pemformat({ style: "currency", currency: "IDR", maximumFractionDigits: 0 });

/** Format Rupiah sesuai bahasa. Intl.NumberFormat menerima BigInt langsung. */
export function formatRupiah(value: bigint, locale: Locale): string {
  return rupiah[locale].format(value);
}

const satuanRupiah = [
  { besar: 1e12, desimal: 2, id: "triliun", en: "trillion" },
  { besar: 1e9, desimal: 1, id: "miliar", en: "billion" },
  { besar: 1e6, desimal: 0, id: "juta", en: "million" },
];

export type RupiahPendek = {
  /** "Rp" atau "IDR " */
  awalan: string;
  /** Angka yang sudah dibulatkan dan ditulis sesuai bahasa: "2,98". */
  angka: string;
  /** "triliun"; kosong bila nilainya di bawah satu juta. */
  satuan: string;
};

/**
 * Rupiah dalam satuan terbesar: triliun 2 desimal, miliar 1, juta 0, tanpa nol di belakang.
 * Pembulatan yang mencapai 1.000 naik satuan (999,96 juta menjadi 1 miliar).
 */
export function pecahRupiah(value: bigint, locale: Locale): RupiahPendek {
  const n = Number(value);
  let i = satuanRupiah.findIndex((s) => n >= s.besar);
  // Nilai di bawah satu juta ditulis lengkap; 999.999 juga, karena belum satu juta.
  const awalan = locale === "en" ? "IDR " : "Rp";
  if (i === -1) return { awalan, angka: formatNumber(n, locale), satuan: "" };

  const bulat = (k: number) => {
    const { besar, desimal } = satuanRupiah[k];
    return Math.round((n / besar) * 10 ** desimal) / 10 ** desimal;
  };
  if (i > 0 && bulat(i) >= 1000) i -= 1;
  return { awalan, angka: formatNumber(bulat(i), locale), satuan: satuanRupiah[i][locale] };
}

/** "Rp2,98 triliun", "Rp4,8 miliar", "Rp350 juta"; EN "IDR 2.98 trillion". */
export function formatRupiahPendek(value: bigint, locale: Locale): string {
  const { awalan, angka, satuan } = pecahRupiah(value, locale);
  return `${awalan}${angka}${satuan ? ` ${satuan}` : ""}`;
}

/**
 * Batas filter dalam juta rupiah: bentuk pendek hanya bila tepat, supaya angkanya tidak
 * berubah karena pembulatan.
 */
export function formatJutaTepat(juta: number, locale: Locale): string {
  const rupiah = Math.round(juta * 1e6);
  const langkah = rupiah >= 1e12 ? 1e10 : rupiah >= 1e9 ? 1e8 : 1e6;
  const format = rupiah % langkah === 0 ? formatRupiahPendek : formatRupiah;
  return format(BigInt(rupiah), locale);
}

export function formatNumber(value: number, locale: Locale): string {
  return angkaBiasa[locale].format(value);
}

/** Gabung daftar sesuai bahasa: "sektor, kecamatan, dan kisaran modal". */
export function formatList(items: string[], locale: Locale): string {
  return new Intl.ListFormat(intlLocale[locale], {
    style: "long",
    type: "conjunction",
  }).format(items);
}

/**
 * Nama kelompok K-Means untuk teks yang sudah menulis "Kelompok ...". Nama bawaannya
 * "Kelompok 2" / "Group 2", jadi tanpa ini terbaca "Kelompok Kelompok 2".
 */
export function namaKelompokSaja(nama: string): string {
  return nama.replace(/^(kelompok|group)\s+/i, "");
}
