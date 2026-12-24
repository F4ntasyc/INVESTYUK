import { describe, expect, it } from "vitest";
import { validasiCari } from "@/lib/beranda/cari";
import { nilaiPer, pilihPerKecamatan, pilihUnggulan, sebaran } from "@/lib/beranda/pilih";
import { penulisAngka } from "@/components/site/angka-naik";
import { cariKecamatan, KECAMATAN_PETA } from "@/lib/peta/kecamatan";

const buat = (id: number, kecamatan: string, nilai: number, featured = false, hari = 1) => ({
  id,
  featured,
  investmentValue: BigInt(nilai),
  publishedAt: new Date(2026, 0, hari),
  district: { slug: kecamatan },
});

describe("pilihPerKecamatan", () => {
  it("memilih satu peluang per kecamatan: unggulan dulu, lalu nilai terbesar", () => {
    const hasil = pilihPerKecamatan([
      buat(1, "a", 100),
      buat(2, "a", 900),
      buat(3, "a", 50, true),
      buat(4, "b", 10),
      buat(5, "b", 20),
      buat(6, "c", 5),
    ]);
    expect(hasil.map((o) => o.id)).toEqual([3, 5, 6]);
  });

  it("memilih nilai terbesar di antara yang sama-sama unggulan, lalu id terkecil", () => {
    expect(
      pilihPerKecamatan([buat(1, "a", 10, true), buat(2, "a", 20, true)]).map((o) => o.id),
    ).toEqual([2]);
    expect(pilihPerKecamatan([buat(9, "a", 10), buat(4, "a", 10)]).map((o) => o.id)).toEqual([4]);
  });

  it("aman untuk daftar kosong", () => {
    expect(pilihPerKecamatan([])).toEqual([]);
  });
});

describe("pilihUnggulan", () => {
  it("melengkapi peluang unggulan dengan yang terbaru", () => {
    const data = [
      buat(1, "a", 1, false, 1),
      buat(2, "a", 1, false, 20),
      buat(3, "a", 1, true, 2),
      buat(4, "a", 1, false, 10),
    ];
    expect(pilihUnggulan(data, 3).map((o) => o.id)).toEqual([3, 2, 4]);
    expect(data.map((o) => o.id)).toEqual([1, 2, 3, 4]); // masukan tidak diubah
  });
});

describe("nilaiPer", () => {
  it("menjumlahkan nilai per kelompok, terbesar dulu", () => {
    const data = [buat(1, "a", 10), buat(2, "b", 25), buat(3, "a", 20)];
    const hasil = nilaiPer(data, (o) => ({
      kunci: o.district.slug.charCodeAt(0),
      isi: o.district.slug,
    }));
    expect(hasil.map((h) => [h.isi, h.nilai])).toEqual([
      ["a", BigInt(30)],
      ["b", BigInt(25)],
    ]);
  });
});

describe("sebaran", () => {
  it("menempatkan nilai di antara yang terkecil dan terbesar", () => {
    expect(sebaran([10, 20, 30])).toEqual({ min: 10, maks: 30, posisi: [0, 0.5, 1] });
    const log = sebaran([10, 100, 1000], true).posisi;
    expect(log[1]).toBeCloseTo(0.5, 10);
  });

  it("aman bila semua nilai sama", () => {
    expect(sebaran([5, 5]).posisi).toEqual([0.5, 0.5]);
  });
});

describe("penulisAngka", () => {
  it.each(["7.855", "7,855", "2,98", "2.98", "37", "1.234,5", "1,234.5"])(
    "%s: hasil akhirnya sama persis",
    (teks) => {
      expect(penulisAngka(teks)(1)).toBe(teks);
    },
  );

  it("menjaga bentuk angka selama menghitung", () => {
    expect(penulisAngka("2,98")(0)).toBe("0,00");
    expect(penulisAngka("7.855")(0.5)).toBe("3.928");
  });
});

describe("peta kecamatan", () => {
  it("berisi 9 kecamatan dan aman untuk slug yang belum ada di peta", () => {
    expect(KECAMATAN_PETA).toHaveLength(9);
    expect(cariKecamatan("kota-harapan")?.nama).toBe("Kota Harapan");
    expect(cariKecamatan("kecamatan-baru")).toBeUndefined();
  });
});

describe("validasiCari (/api/cari)", () => {
  const cek = (o: Record<string, string>) => validasiCari(new URLSearchParams(o));

  it("menerima kueri yang wajar dan merapikan spasi", () => {
    expect(cek({ q: "  lahan   perikanan ", locale: "id" })).toEqual({
      ok: true,
      q: "lahan perikanan",
      locale: "id",
    });
    expect(cek({ q: "ko", locale: "en" }).ok).toBe(true);
    expect(cek({ q: "a".repeat(100), locale: "id" }).ok).toBe(true);
  });

  it("menolak q yang kosong, terlalu pendek, atau terlalu panjang", () => {
    for (const q of ["", " ", "a", " a ", "a".repeat(101)]) {
      expect(cek({ q, locale: "id" })).toEqual({ ok: false, galat: "q" });
    }
    expect(cek({ locale: "id" })).toEqual({ ok: false, galat: "q" });
  });

  it("menolak locale yang tidak dikenal atau tidak ada", () => {
    expect(cek({ q: "kopi", locale: "fr" })).toEqual({ ok: false, galat: "locale" });
    expect(cek({ q: "kopi" })).toEqual({ ok: false, galat: "locale" });
  });
});
