// Alamat /peluang: satu-satunya tempat parameter dibaca dan ditulis, dipakai halaman (server),
// batang filter, dan peta (klien). Nama dan format parameter tidak boleh berubah.
import type { BudgetPreset } from "@/lib/recommend/score";

export const URUTAN = ["relevan", "nilai-desc", "nilai-asc", "roi-desc", "terbaru"] as const;
export type Urutan = (typeof URUTAN)[number];
export const MODAL = ["kecil", "menengah", "besar"] as const satisfies readonly BudgetPreset[];

export type Kueri = {
  q: string;
  sektor: string[];
  kecamatan: string[];
  modal?: BudgetPreset;
  /** Juta rupiah. */
  min?: number;
  maks?: number;
  kelompok?: number;
  /** Hanya bila dipilih dan berbeda dari urutan awal. */
  urut?: Urutan;
  peta: boolean;
  /** Kunci token terdeteksi yang diabaikan; hanya berarti bila ada q. */
  abaikan: string[];
  persis: boolean;
};

type Parameter = Record<string, string | string[] | undefined>;

const daftar = (v: string | string[] | undefined) => [
  ...new Set((Array.isArray(v) ? v : [v ?? ""]).map((s) => s.trim()).filter(Boolean)),
];
const satu = (v: string | string[] | undefined) => (typeof v === "string" ? v.trim() : "");
const juta = (v: string | string[] | undefined) => {
  const n = satu(v) === "" ? NaN : Number(satu(v));
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

/** Tanpa kata pencarian: nilai tertinggi. Dengan kata pencarian: paling relevan. */
export const urutanAwal = (q: string): Urutan => (q ? "relevan" : "nilai-desc");

export function bacaKueri(sp: Parameter): Kueri {
  const q = satu(sp.q).slice(0, 100).trim();
  let min = juta(sp.min);
  let maks = juta(sp.maks);
  if (min !== undefined && maks !== undefined && min > maks) [min, maks] = [maks, min];
  const kelompok = Number(satu(sp.kelompok));
  const urut = URUTAN.find((u) => u === satu(sp.urut));
  return {
    q,
    sektor: daftar(sp.sektor),
    kecamatan: daftar(sp.kecamatan),
    modal: MODAL.find((m) => m === satu(sp.modal)),
    min,
    maks,
    kelompok: Number.isInteger(kelompok) && kelompok > 0 ? kelompok : undefined,
    // "Relevan" tidak berarti apa-apa tanpa kata pencarian.
    urut: urut === urutanAwal(q) || (urut === "relevan" && !q) ? undefined : urut,
    peta: sp.tampilan === "peta",
    abaikan: q ? daftar(sp.abaikan) : [],
    persis: q !== "" && sp.persis === "1",
  };
}

/** Parameter untuk <Link>; `hal` selalu kembali ke awal kecuali diisi. */
export function keParameter(k: Kueri, hal = 1): Record<string, string | string[]> {
  const semua: Parameter = {
    q: k.q,
    sektor: k.sektor,
    kecamatan: k.kecamatan,
    modal: k.modal,
    min: k.min?.toString(),
    maks: k.maks?.toString(),
    kelompok: k.kelompok?.toString(),
    urut: k.urut === urutanAwal(k.q) ? undefined : k.urut,
    tampilan: k.peta ? "peta" : undefined,
    abaikan: k.q ? k.abaikan : undefined,
    persis: k.q && k.persis ? "1" : undefined,
    hal: hal > 1 ? String(hal) : undefined,
  };
  return Object.fromEntries(
    Object.entries(semua).filter((e): e is [string, string | string[]] => Boolean(e[1]?.length)),
  );
}

export function keAlamat(k: Kueri): string {
  const p = new URLSearchParams();
  for (const [nama, isi] of Object.entries(keParameter(k)))
    for (const v of [isi].flat()) p.append(nama, v);
  const teks = p.toString();
  return teks ? `/peluang?${teks}` : "/peluang";
}

/** Filter yang dibaca dari kalimat pencarian dan sedang berlaku. */
export type Terdeteksi = { sektor: string[]; kecamatan: string[]; min?: number; maks?: number };

const tambah = (a: string[], ...b: string[]) => [...new Set([...a, ...b])];

/** Pasang atau lepas satu sektor/kecamatan, termasuk yang terbaca dari kalimat. */
export function pilih(
  k: Kueri,
  grup: "sektor" | "kecamatan",
  slug: string,
  nyala: boolean,
  terdeteksi: Terdeteksi,
): Kueri {
  const kunci = `${grup}:${slug}`;
  if (nyala)
    return {
      ...k,
      [grup]: tambah(k[grup], slug),
      abaikan: k.abaikan.filter((x) => x !== kunci),
    };
  return {
    ...k,
    [grup]: k[grup].filter((x) => x !== slug),
    abaikan: terdeteksi[grup].includes(slug) ? tambah(k.abaikan, kunci) : k.abaikan,
  };
}

/** Lepas semua kecamatan; dipakai "Seluruh kabupaten" dan klik kecamatan di peta. */
export function lepasKecamatan(k: Kueri, terdeteksi: Terdeteksi): Kueri {
  return {
    ...k,
    kecamatan: [],
    abaikan: tambah(k.abaikan, ...terdeteksi.kecamatan.map((s) => `kecamatan:${s}`)),
  };
}

/** Klik kecamatan di peta: hanya kecamatan itu, atau lepas bila memang hanya itu. */
export function klikKecamatan(k: Kueri, slug: string, terdeteksi: Terdeteksi): Kueri {
  const kini = tambah(k.kecamatan, ...terdeteksi.kecamatan);
  const kosong = lepasKecamatan(k, terdeteksi);
  if (kini.length === 1 && kini[0] === slug) return kosong;
  return {
    ...kosong,
    kecamatan: [slug],
    abaikan: kosong.abaikan.filter((x) => x !== `kecamatan:${slug}`),
  };
}

/** Pilihan siap pakai mengosongkan min/maks, juga yang terbaca dari kalimat. */
export function pilihModal(k: Kueri, modal: BudgetPreset | undefined, t: Terdeteksi): Kueri {
  return {
    ...k,
    modal,
    min: undefined,
    maks: undefined,
    abaikan: tambah(
      k.abaikan,
      ...(t.min !== undefined ? ["min"] : []),
      ...(t.maks !== undefined ? ["maks"] : []),
    ),
  };
}

/** Isian min/maks mengosongkan pilihan siap pakai. Terbalik? Ditukar. */
export function isiNilai(
  k: Kueri,
  min: number | undefined,
  maks: number | undefined,
  t: Terdeteksi,
): Kueri {
  if (min !== undefined && maks !== undefined && min > maks) [min, maks] = [maks, min];
  // Nilai yang masih sama dengan bacaan kalimat dibiarkan sebagai bacaan.
  const abaikan = [
    ...(t.min !== undefined && min === undefined ? ["min"] : []),
    ...(t.maks !== undefined && maks === undefined ? ["maks"] : []),
  ];
  return {
    ...k,
    modal: min === undefined && maks === undefined ? k.modal : undefined,
    min: min === t.min ? undefined : min,
    maks: maks === t.maks ? undefined : maks,
    abaikan: tambah(k.abaikan, ...abaikan),
  };
}
