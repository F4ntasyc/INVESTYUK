// Hitungan di atas hasil /peluang: ringkasan, jumlah per pilihan filter, dan saran saat kosong.
// Fungsi MURNI atas semua peluang terbit yang dibaca sekali; aturannya mengikuti
// queryOpportunities (src/lib/data/opportunities.ts) supaya jumlahnya sama dengan hasilnya.
import type { BudgetPreset } from "@/lib/recommend/score";
import { MODAL, type Kueri } from "./kueri";

export type BarisSaring = {
  sektor: string;
  kecamatan: string;
  kelompok: number | null;
  nilai: bigint;
  roi: number;
  balikModal: number;
  pekerja: number | null;
  /** Judul dan ringkasan dua bahasa, lewat `rapikan`. */
  kata: string;
};

/** Hasil baca kalimat pencarian setelah "abaikan" diterapkan. */
export type Terurai = {
  sectors: string[];
  districts: string[];
  minJuta?: number;
  maxJuta?: number;
  kata: string[];
};

export type Saringan = {
  sektor: string[];
  kecamatan: string[];
  modal?: BudgetPreset;
  min?: number;
  maks?: number;
  kelompok?: number;
  kata: string[];
};
export type Grup = "sektor" | "kecamatan" | "nilai" | "kelompok";

const MILIAR = 1_000_000_000;

/** Sama dengan pencocokan database: huruf besar/kecil dan aksen tidak dibedakan. */
export const rapikan = (teks: string) =>
  teks
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();

export function gabungkan(k: Kueri, u: Terurai | null): Saringan {
  return {
    sektor: [...new Set([...k.sektor, ...(u?.sectors ?? [])])],
    kecamatan: [...new Set([...k.kecamatan, ...(u?.districts ?? [])])],
    modal: k.modal,
    min: k.min ?? u?.minJuta,
    maks: k.maks ?? u?.maxJuta,
    kelompok: k.kelompok,
    kata: (u?.kata ?? []).map(rapikan),
  };
}

function cocokModal(nilai: number, modal: BudgetPreset | undefined, min?: number, maks?: number) {
  // Isian min/maks menggantikan batas "menengah" di sisi yang sama, seperti di queryOpportunities.
  if (modal === "kecil" && !(nilai < MILIAR)) return false;
  if (modal === "besar" && !(nilai > 25 * MILIAR)) return false;
  const bawah = min !== undefined ? min * 1e6 : modal === "menengah" ? MILIAR : 0;
  const atas = maks !== undefined ? maks * 1e6 : modal === "menengah" ? 25 * MILIAR : Infinity;
  return nilai >= bawah && nilai <= atas;
}

/** `tanpa` = grup filter yang tidak diperhitungkan. */
export function cocok(b: BarisSaring, f: Saringan, tanpa?: Grup): boolean {
  return (
    (tanpa === "sektor" || !f.sektor.length || f.sektor.includes(b.sektor)) &&
    (tanpa === "kecamatan" || !f.kecamatan.length || f.kecamatan.includes(b.kecamatan)) &&
    (tanpa === "nilai" || cocokModal(Number(b.nilai), f.modal, f.min, f.maks)) &&
    (tanpa === "kelompok" || f.kelompok === undefined || b.kelompok === f.kelompok) &&
    (!f.kata.length || f.kata.some((k) => b.kata.includes(k)))
  );
}

/**
 * Kata kunci dilepas bila tidak ada yang memuatnya (catatan "dilonggarkan"), kecuali bila ada
 * hasil dekat: jumlahnya tetap hanya menghitung hasil kata.
 */
export function longgarkan(
  semua: readonly BarisSaring[],
  f: Saringan,
  adaDekat = false,
): Saringan {
  return !adaDekat && f.kata.length && !semua.some((b) => cocok(b, f)) ? { ...f, kata: [] } : f;
}

export type JumlahPilihan = {
  sektor: Record<string, number>;
  kecamatan: Record<string, number>;
  modal: Record<BudgetPreset, number>;
  kelompok: Record<string, number>;
};

/** Jumlah peluang tiap pilihan bila dipilih, dengan filter di grup lain tetap berlaku. */
export function jumlahPerPilihan(
  semua: readonly BarisSaring[],
  saringan: Saringan,
  adaDekat = false,
): JumlahPilihan {
  const f = longgarkan(semua, saringan, adaDekat);
  const hitung = (tanpa: Grup, kunci: (b: BarisSaring) => string | number | null) => {
    const jumlah: Record<string, number> = {};
    for (const b of semua) {
      const k = kunci(b);
      if (k !== null && cocok(b, f, tanpa)) jumlah[k] = (jumlah[k] ?? 0) + 1;
    }
    return jumlah;
  };
  const modal = hitung(
    "nilai",
    (b) => MODAL.find((m) => cocokModal(Number(b.nilai), m)) ?? null,
  );
  return {
    sektor: hitung("sektor", (b) => b.sektor),
    kecamatan: hitung("kecamatan", (b) => b.kecamatan),
    modal: { kecil: 0, menengah: 0, besar: 0, ...modal },
    kelompok: hitung("kelompok", (b) => b.kelompok),
  };
}

export type Ringkasan = {
  jumlah: number;
  total: bigint;
  modalMulai: bigint;
  roi: [number, number];
  balikModal: [number, number];
  /** Null bila tidak satu pun punya estimasi. */
  pekerja: number | null;
};

/** Null bila daftarnya kosong. */
export function ringkas(
  daftar: readonly Pick<BarisSaring, "nilai" | "roi" | "balikModal" | "pekerja">[],
): Ringkasan | null {
  if (daftar.length === 0) return null;
  const rentang = (n: number[]): [number, number] => [Math.min(...n), Math.max(...n)];
  const pekerja = daftar.flatMap((b) => (b.pekerja === null ? [] : [b.pekerja]));
  return {
    jumlah: daftar.length,
    total: daftar.reduce((t, b) => t + b.nilai, BigInt(0)),
    modalMulai: daftar.reduce((m, b) => (b.nilai < m ? b.nilai : m), daftar[0].nilai),
    roi: rentang(daftar.map((b) => b.roi)),
    balikModal: rentang(daftar.map((b) => b.balikModal)),
    pekerja: pekerja.length ? pekerja.reduce((a, b) => a + b, 0) : null,
  };
}

export type Saran = { filter: "sektor" | "kecamatan" | "modal" | "min" | "maks" | "kelompok"; jumlah: number; kueri: Kueri };

/**
 * Paling banyak tiga filter yang bila dilepas langsung ada hasilnya, terbanyak dulu. `urai`
 * membaca ulang kalimat pencarian, karena filter yang diabaikan kembali menjadi kata kunci.
 */
export function saranKosong(
  semua: readonly BarisSaring[],
  k: Kueri,
  urai: (abaikan: string[]) => Terurai | null,
): Saran[] {
  const kini = urai(k.abaikan);
  const f = gabungkan(k, kini);
  const lepas = (ubah: Partial<Kueri>, kunci: string[]): Kueri => ({
    ...k,
    ...ubah,
    abaikan: [...new Set([...k.abaikan, ...kunci])],
  });
  const calon: [Saran["filter"], boolean, Kueri][] = [
    [
      "sektor",
      f.sektor.length > 0,
      lepas({ sektor: [] }, (kini?.sectors ?? []).map((s) => `sektor:${s}`)),
    ],
    [
      "kecamatan",
      f.kecamatan.length > 0,
      lepas({ kecamatan: [] }, (kini?.districts ?? []).map((s) => `kecamatan:${s}`)),
    ],
    ["modal", f.modal !== undefined, lepas({ modal: undefined }, [])],
    ["min", f.min !== undefined, lepas({ min: undefined }, kini?.minJuta !== undefined ? ["min"] : [])],
    ["maks", f.maks !== undefined, lepas({ maks: undefined }, kini?.maxJuta !== undefined ? ["maks"] : [])],
    ["kelompok", f.kelompok !== undefined, lepas({ kelompok: undefined }, [])],
  ];
  return calon
    .filter(([, ada]) => ada)
    .map(([filter, , kueri]) => {
      const g = longgarkan(semua, gabungkan(kueri, urai(kueri.abaikan)));
      return { filter, kueri, jumlah: semua.filter((b) => cocok(b, g)).length };
    })
    .filter((s) => s.jumlah > 0)
    .sort((a, b) => b.jumlah - a.jumlah)
    .slice(0, 3);
}
