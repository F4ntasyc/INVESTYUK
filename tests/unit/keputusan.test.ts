import { describe, expect, it } from "vitest";
import en from "../../messages/features/en/keputusan.json";
import id from "../../messages/features/id/keputusan.json";
import { opportunities } from "../../prisma/seed-data/opportunities";
import { bacaJumlah } from "@/lib/beranda/cari";
import { bobotUntuk } from "@/lib/keputusan/bobot";
import { buatSkala, posisi } from "@/lib/keputusan/posisi";
import {
  alamatRekomendasi,
  bacaPilihan,
  PILIHAN_KOSONG,
  tanpaPilihan,
} from "@/lib/keputusan/rekomendasi";
import { tandaUnggul, unggulSendiri } from "@/lib/keputusan/unggul";
import { saringUraian } from "@/lib/keputusan/uraian";
import { KECAMATAN_PETA } from "@/lib/peta/kecamatan";
import { pelabuhanTerdekat } from "@/lib/peta/pin";

describe("posisi di antara peluang lain", () => {
  it("ujung atas dan bawah", () => {
    expect(posisi(9, [1, 2, 3])).toEqual({ jenis: "atas" });
    expect(posisi(0, [1, 2, 3])).toEqual({ jenis: "bawah" });
  });

  it("di tengah: arah yang jumlahnya lebih banyak", () => {
    expect(posisi(5, [1, 2, 3, 9])).toEqual({ jenis: "lebih", n: 3 });
    expect(posisi(5, [1, 7, 8, 9])).toEqual({ jenis: "kurang", n: 3 });
  });

  it("nilai yang sama tidak dihitung", () => {
    expect(posisi(5, [5, 5, 1])).toEqual({ jenis: "lebih", n: 1 });
    // Seri di puncak bukan yang tertinggi.
    expect(posisi(9, [9, 1, 2])).toEqual({ jenis: "lebih", n: 2 });
    expect(posisi(5, [5, 5])).toEqual({ jenis: "sama" });
  });

  it("tanpa pembanding tidak ada kalimatnya", () => {
    expect(posisi(5, [])).toBeNull();
  });

  it("balik modal dikirim negatif: yang tercepat paling atas", () => {
    expect(posisi(-2, [-3, -10])).toEqual({ jenis: "atas" });
  });

  it("skala garis 0 sampai 100, logaritmik bila diminta", () => {
    expect([1, 50.5, 100].map(buatSkala([1, 100]))).toEqual([0, 50, 100]);
    expect(buatSkala([1, 100], true)(10)).toBe(50);
    expect(buatSkala([0, 100], true)(0)).toBe(0);
    expect(buatSkala([7, 7])(7)).toBe(50);
  });

  it("tiap ukuran punya kelima kalimatnya di kedua bahasa", () => {
    for (const pesan of [id, en])
      for (const kalimat of Object.values(pesan.keputusan.detail.posisi))
        expect(Object.keys(kalimat).sort()).toEqual(["atas", "bawah", "kurang", "lebih", "sama"]);
  });
});

describe("saringUraian", () => {
  it("membuang lokasi, skala, dan catatan estimasi dari semua peluang seed", () => {
    for (const o of opportunities)
      for (const [asli, ringkasan] of [
        [o.descriptionId, o.summaryId],
        [o.descriptionEn, o.summaryEn],
      ]) {
        const hasil = saringUraian(asli);
        expect(hasil, o.slug).not.toMatch(/\*\*(Lokasi|Location|Skala|Scale)\.\*\*/);
        expect(hasil, o.slug).not.toMatch(/simulasi|simulation/);
        // Tiga paragraf bawaan saja yang hilang.
        const jumlah = (t: string) => t.split(/\n\s*\n/).filter((p) => p.trim()).length;
        expect(jumlah(asli) - jumlah(hasil), `${o.slug} ${ringkasan}`).toBe(3);
      }
  });

  it("paragraf lain tetap ada, termasuk yang berlabel sama tetapi ditulis sendiri", () => {
    const teks = [
      "Pembuka **tebal**.",
      "**Lokasi.** Lahannya di tepi jalan provinsi, 2 km dari pasar.",
      "- satu\n- dua",
      "**Skala.** Bisa dibangun dalam dua tahap.",
    ].join("\n\n");
    expect(saringUraian(teks)).toBe(teks);
    expect(
      saringUraian(`${teks}\r\n\r\n**Lokasi.** Kecamatan Sari Mekar, Kabupaten ABC.\r\n`),
    ).toBe(teks);
  });

  it("kosong bila hanya berisi paragraf bawaan", () => {
    expect(saringUraian("**Location.** Sari Mekar District, ABC Regency.")).toBe("");
  });
});

describe("tanda unggul", () => {
  const o = (roi: number, balikModal: number, pekerja: number | null) => ({
    roi,
    balikModal,
    pekerja,
  });

  it("ROI tertinggi, balik modal tercepat, pekerja terbanyak", () => {
    const tanda = tandaUnggul([o(9, 11.1, 2000), o(12, 8.3, 300), o(32, 3.1, 12)]);
    expect(tanda).toEqual({
      roi: [false, false, true],
      balikModal: [false, false, true],
      pekerja: [true, false, false],
    });
    expect(unggulSendiri(tanda)).toEqual([
      { indeks: 2, aspek: ["roi", "balikModal"] },
      { indeks: 0, aspek: ["pekerja"] },
    ]);
  });

  it("seri: semuanya ditandai, tetapi tidak disebut di kalimat ringkas", () => {
    const tanda = tandaUnggul([o(30, 3, 5), o(30, 3, 5), o(10, 9, 9)]);
    expect(tanda.roi).toEqual([true, true, false]);
    expect(tanda.balikModal).toEqual([true, true, false]);
    expect(unggulSendiri(tanda)).toEqual([{ indeks: 2, aspek: ["pekerja"] }]);
  });

  it("semua sama atau sendirian: tidak ada tanda", () => {
    for (const daftar of [[o(10, 5, 7), o(10, 5, 7)], [o(10, 5, 7)]]) {
      const tanda = tandaUnggul(daftar);
      expect(Object.values(tanda).flat()).not.toContain(true);
      expect(unggulSendiri(tanda)).toEqual([]);
    }
  });

  it("data pekerja yang kosong tidak ikut dibandingkan", () => {
    expect(tandaUnggul([o(1, 1, null), o(2, 2, 5), o(3, 3, 8)]).pekerja).toEqual([
      false,
      false,
      true,
    ]);
    expect(tandaUnggul([o(1, 1, null), o(2, 2, 5)]).pekerja).toEqual([false, false]);
  });
});

describe("dokumen di /prosedur sama dengan syarat di halaman detail", () => {
  const skala = (nilai: number) =>
    nilai < 1e9 ? "kecil" : nilai <= 25e9 ? "menengah" : "besar";

  it.each([
    ["ID", id.keputusan, "textId"],
    ["EN", en.keputusan, "textEn"],
  ] as const)("%s", (_, pesan, teks) => {
    for (const o of opportunities) {
      const harapan = [
        ...pesan.syaratSkala[skala(Number(o.investmentValue))],
        pesan.syaratSektor[o.sector],
      ];
      expect(harapan, o.slug).toEqual(o.requirements.map((r) => r[teks]));
    }
  });
});

describe("pilihan /rekomendasi", () => {
  const baca = (sp: Record<string, string | string[] | undefined>) =>
    bacaPilihan(sp, ["energi", "perikanan"], ["sari-mekar"]);

  it("dibaca dan ditulis dengan nama parameter yang sama", () => {
    const p = baca({
      sektor: ["energi", "perikanan"],
      kecamatan: "sari-mekar",
      modal: "kecil",
      prioritas: "jobs",
    });
    expect(alamatRekomendasi(p)).toBe(
      "/rekomendasi?sektor=energi&sektor=perikanan&kecamatan=sari-mekar&modal=kecil&prioritas=jobs",
    );
  });

  it("nilai kosong dari form tanpa JavaScript dan slug asing diabaikan", () => {
    const p = baca({ sektor: ["asing", "energi", "energi"], modal: "", prioritas: "" });
    expect(p.sektor).toEqual(["energi"]);
    expect(tanpaPilihan(baca({ modal: "", prioritas: "", sektor: "asing" }))).toBe(true);
    expect(alamatRekomendasi(PILIHAN_KOSONG)).toBe("/rekomendasi");
  });

  it("bobot selalu berjumlah 100", () => {
    const penuh = (p: Parameters<typeof bobotUntuk>[0]) =>
      bobotUntuk(p).map((b) => b.nilai?.penuh ?? 0);
    // Urutan: sektor, modal, lokasi, prioritas.
    expect(penuh(PILIHAN_KOSONG)).toEqual([35, 25, 20, 20]);
    for (const p of [
      baca({ sektor: "energi" }),
      baca({ sektor: "energi", modal: "besar" }),
      baca({ modal: "besar", prioritas: "roi", kecamatan: "sari-mekar" }),
    ])
      expect(penuh(p).reduce((a, b) => a + b, 0)).toBe(100);
    expect(penuh(baca({ sektor: "energi" }))).toEqual([100, 0, 0, 0]);
  });
});

describe("pelabuhan dan jumlah hasil pencarian", () => {
  it("semua kecamatan di peta punya satu pelabuhan; yang lain tidak", () => {
    for (const k of KECAMATAN_PETA) expect(pelabuhanTerdekat(k.slug), k.slug).not.toBeNull();
    expect(pelabuhanTerdekat("kecamatan-baru")).toBeNull();
  });

  it("jumlah hasil bawaan tiga, paling banyak dua belas", () => {
    const n = (teks: string) => bacaJumlah(new URLSearchParams(teks));
    expect([n(""), n("jumlah=12"), n("jumlah=13"), n("jumlah=x"), n("jumlah=0")]).toEqual([
      3, 12, 3, 3, 3,
    ]);
  });
});
