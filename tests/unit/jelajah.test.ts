import { describe, expect, it } from "vitest";
import {
  bacaKueri,
  isiNilai,
  keAlamat,
  klikKecamatan,
  pilih,
  pilihModal,
  type Kueri,
  type Terdeteksi,
} from "@/lib/peluang/kueri";
import {
  cocok,
  gabungkan,
  jumlahPerPilihan,
  rapikan,
  ringkas,
  saranKosong,
  type BarisSaring,
  type Terurai,
} from "@/lib/peluang/saring";
import { formatJutaTepat } from "@/lib/format";
import { hitungBidang } from "@/lib/peta/bidang";
import { cariKecamatan, KECAMATAN_PETA } from "@/lib/peta/kecamatan";
import { JARAK_PIN, letakPin, PIN_TETAP } from "@/lib/peta/pin";
import { perWilayah, WILAYAH } from "@/lib/peta/wilayah";

const buat = (
  sektor: string,
  kecamatan: string,
  miliar: number,
  lain: Partial<BarisSaring> = {},
): BarisSaring => ({
  sektor,
  kecamatan,
  kelompok: null,
  nilai: BigInt(Math.round(miliar * 1e9)),
  roi: 15,
  balikModal: 5,
  pekerja: 10,
  kata: "",
  ...lain,
});
const kueri = (alamat = ""): Kueri => {
  const p = new URLSearchParams(alamat);
  return bacaKueri(
    Object.fromEntries([...new Set(p.keys())].map((k) => [k, p.getAll(k).length > 1 ? p.getAll(k) : p.get(k)!])),
  );
};
const TANPA: Terdeteksi = { sektor: [], kecamatan: [] };

const SEMUA = [
  buat("perikanan", "sari-mekar", 0.35, { kata: rapikan("Budidaya lele bioflok"), kelompok: 1 }),
  buat("perikanan", "muara-sentosa", 4.8, { kata: rapikan("Tambak udang vaname") }),
  buat("energi", "gunung-damar", 850, { kata: rapikan("Panas bumi"), kelompok: 2 }),
  buat("pariwisata", "muara-sentosa", 25, { kata: rapikan("Resor di pantai") }),
];

describe("kueri /peluang", () => {
  it("membaca format lama: parameter berulang, angka juta, dan urutan", () => {
    const k = kueri("sektor=energi&sektor=perikanan&kecamatan=sari-mekar&maks=500&urut=terbaru");
    expect(k).toMatchObject({
      sektor: ["energi", "perikanan"],
      kecamatan: ["sari-mekar"],
      maks: 500,
      urut: "terbaru",
      peta: false,
    });
    expect(keAlamat(k)).toBe(
      "/peluang?sektor=energi&sektor=perikanan&kecamatan=sari-mekar&maks=500&urut=terbaru",
    );
  });

  it("menukar min dan maks yang terbalik dan membuang nilai yang tidak sah", () => {
    expect(kueri("min=900&maks=100")).toMatchObject({ min: 100, maks: 900 });
    const k = kueri("min=-5&maks=abc&kelompok=0&modal=raksasa&urut=acak&min=");
    expect(k).toMatchObject({ min: undefined, maks: undefined, modal: undefined, urut: undefined });
    expect(k.kelompok).toBeUndefined();
  });

  it("urutan awal tidak ditulis di alamat dan bergantung pada kata pencarian", () => {
    expect(kueri("urut=nilai-desc").urut).toBeUndefined();
    expect(kueri("urut=relevan").urut).toBeUndefined();
    expect(kueri("q=kopi&urut=relevan").urut).toBeUndefined();
    expect(kueri("q=kopi&urut=nilai-desc").urut).toBe("nilai-desc");
  });

  it("abaikan dan persis hanya berlaku bila ada q", () => {
    expect(kueri("abaikan=min&persis=1")).toMatchObject({ abaikan: [], persis: false });
    expect(keAlamat({ ...kueri("q=kopi&abaikan=min&persis=1"), q: "" })).toBe("/peluang");
  });

  it("pilihan siap pakai dan isian min/maks saling mengosongkan", () => {
    const isian = isiNilai(kueri("modal=kecil"), 900, 200, TANPA);
    expect(isian).toMatchObject({ modal: undefined, min: 200, maks: 900 });
    const terbaca = { ...TANPA, maks: 500 };
    expect(pilihModal(kueri("q=x&min=5"), "besar", terbaca)).toMatchObject({
      modal: "besar",
      min: undefined,
      abaikan: ["maks"],
    });
    // Bacaan kalimat yang tidak diubah tetap sebagai bacaan; yang dikosongkan diabaikan.
    expect(isiNilai(kueri("q=x"), 100, 500, terbaca)).toMatchObject({ min: 100, maks: undefined });
    expect(isiNilai(kueri("q=x"), 100, undefined, terbaca).abaikan).toEqual(["maks"]);
  });

  it("melepas filter yang terbaca dari kalimat memakai abaikan", () => {
    const t = { ...TANPA, sektor: ["perikanan"], kecamatan: ["sari-mekar"] };
    const lepas = pilih(kueri("q=perikanan"), "sektor", "perikanan", false, t);
    expect(lepas.abaikan).toEqual(["sektor:perikanan"]);
    expect(pilih(lepas, "sektor", "perikanan", true, t)).toMatchObject({
      sektor: ["perikanan"],
      abaikan: [],
    });
    expect(klikKecamatan(kueri("q=x"), "sari-mekar", t)).toMatchObject({
      kecamatan: [],
      abaikan: ["kecamatan:sari-mekar"],
    });
    expect(klikKecamatan(kueri("kecamatan=a&kecamatan=b"), "a", TANPA).kecamatan).toEqual(["a"]);
  });
});

describe("ringkas", () => {
  it("menghitung dari semua hasil dan melewati pekerja yang tidak diketahui", () => {
    expect(
      ringkas([
        buat("a", "x", 2, { roi: 12.5, balikModal: 4, pekerja: 7 }),
        buat("b", "y", 1, { roi: 20, balikModal: 9, pekerja: null }),
      ]),
    ).toEqual({
      jumlah: 2,
      total: BigInt(3e9),
      modalMulai: BigInt(1e9),
      roi: [12.5, 20],
      balikModal: [4, 9],
      pekerja: 7,
    });
  });
  it("null bila kosong, dan pekerja null bila tidak ada estimasi", () => {
    expect(ringkas([])).toBeNull();
    expect(ringkas([buat("a", "x", 1, { pekerja: null })])?.pekerja).toBeNull();
  });
});

describe("jumlahPerPilihan", () => {
  it("memperhitungkan filter lain, bukan filter di grupnya sendiri", () => {
    const j = jumlahPerPilihan(SEMUA, gabungkan(kueri("sektor=perikanan"), null));
    expect(j.sektor).toEqual({ perikanan: 2, energi: 1, pariwisata: 1 });
    expect(j.kecamatan).toEqual({ "sari-mekar": 1, "muara-sentosa": 1 });
    expect(j.modal).toEqual({ kecil: 1, menengah: 1, besar: 0 });
    expect(j.kelompok).toEqual({ 1: 1 });
  });

  it("jumlah tiap pilihan sama dengan hasil bila pilihan itu dipakai", () => {
    const dasar = kueri("kecamatan=muara-sentosa&min=1000");
    const j = jumlahPerPilihan(SEMUA, gabungkan(dasar, null));
    for (const s of ["perikanan", "energi", "pariwisata"]) {
      const f = gabungkan({ ...dasar, sektor: [s] }, null);
      expect(j.sektor[s] ?? 0).toBe(SEMUA.filter((b) => cocok(b, f)).length);
    }
  });

  it("batas kisaran modal sama dengan queryOpportunities (1 dan 25 miliar = menengah)", () => {
    const j = jumlahPerPilihan(
      [0.999, 1, 25, 25.001].map((n) => buat("a", "x", n)),
      gabungkan(kueri(), null),
    );
    expect(j.modal).toEqual({ kecil: 1, menengah: 2, besar: 1 });
  });

  it("kata kunci ikut menyaring, tetapi dilepas bila tidak ada yang cocok", () => {
    const u = (kata: string[]): Terurai => ({ sectors: [], districts: [], kata });
    expect(jumlahPerPilihan(SEMUA, gabungkan(kueri("q=x"), u(["udang"]))).sektor).toEqual({
      perikanan: 1,
    });
    expect(
      jumlahPerPilihan(SEMUA, gabungkan(kueri("q=x"), u(["helikopter"]))).sektor.perikanan,
    ).toBe(2);
  });
});

describe("saranKosong", () => {
  it("hanya filter yang bila dilepas langsung ada hasilnya, terbanyak dulu", () => {
    const k = kueri("sektor=energi&kecamatan=muara-sentosa");
    const s = saranKosong(SEMUA, k, () => null);
    expect(s.map((x) => [x.filter, x.jumlah])).toEqual([
      ["sektor", 2],
      ["kecamatan", 1],
    ]);
    expect(keAlamat(s[0].kueri)).toBe("/peluang?kecamatan=muara-sentosa");
  });

  it("paling banyak tiga, dan kosong bila melepas satu filter tidak cukup", () => {
    const banyak = kueri("sektor=energi&kecamatan=sari-mekar&kelompok=9&maks=1");
    expect(saranKosong(SEMUA, banyak, () => null)).toEqual([]);
    const satu = [buat("a", "x", 1, { kelompok: 1 })];
    const f = kueri("sektor=a&kecamatan=x&maks=1");
    expect(saranKosong(satu, f, () => null).length).toBeLessThanOrEqual(3);
  });

  it("filter yang terbaca dari kalimat dilepas lewat abaikan", () => {
    const urai = (abaikan: string[]): Terurai => ({
      sectors: abaikan.includes("sektor:energi") ? [] : ["energi"],
      districts: abaikan.includes("kecamatan:sari-mekar") ? [] : ["sari-mekar"],
      kata: abaikan.includes("sektor:energi") ? ["energi"] : [],
    });
    const s = saranKosong(SEMUA, kueri("q=energi di sari mekar"), urai);
    expect(s.map((x) => [x.filter, x.kueri.abaikan])).toEqual([
      ["sektor", ["sektor:energi"]],
      ["kecamatan", ["kecamatan:sari-mekar"]],
    ]);
  });
});

describe("peta", () => {
  it("sembilan kecamatan masuk tepat satu wilayah", () => {
    const semua = WILAYAH.flatMap((w) => w.kecamatan);
    expect([...semua].sort()).toEqual(KECAMATAN_PETA.map((k) => k.slug).sort());
    expect(new Set(semua).size).toBe(9);
  });

  it("kecamatan baru tanpa wilayah masuk kelompok terakhir", () => {
    const k = perWilayah(["desa-baru", "gunung-damar"], (x) => x);
    expect(k).toEqual([
      { kunci: "pegunungan", isi: ["gunung-damar"] },
      { kunci: null, isi: ["desa-baru"] },
    ]);
  });

  it("pin cadangan: di kecamatannya, tidak menumpuk, dan tetap di tempatnya", () => {
    const tetap = Object.keys(PIN_TETAP).map((slug) => ({ slug, kecamatan: "kota-harapan" }));
    const baru = Array.from({ length: 5 }, (_, i) => ({ slug: `baru-${i}`, kecamatan: "sari-mekar" }));
    const letak = letakPin([...tetap, ...baru, { slug: "asing", kecamatan: "desa-baru" }]);
    expect(letak.has("asing")).toBe(false);
    const titik = [...letak.values()];
    const [x0, y0, x1, y1] = cariKecamatan("sari-mekar")!.kotak;
    for (const { slug } of baru) {
      const p = letak.get(slug)!;
      expect(p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1).toBe(true);
      const terdekat = Math.min(
        ...titik.filter((q) => q !== p).map((q) => Math.hypot(q[0] - p[0], q[1] - p[1])),
      );
      expect(terdekat).toBeGreaterThanOrEqual(JARAK_PIN);
    }
    expect(letakPin([...tetap, ...baru]).get("baru-3")).toEqual(letak.get("baru-3"));
  });

  it("bidang pandang memuat kecamatan yang didekati dengan rasio wadahnya", () => {
    const [x, y, w, h] = hitungBidang(["gunung-damar", "bukit-kenanga"], 800, 700, false);
    expect(w / h).toBeCloseTo(800 / 700);
    expect(x).toBeLessThan(554);
    expect(x + w).toBeGreaterThan(1205);
    expect(y).toBeLessThan(18);
    const semua = KECAMATAN_PETA.map((k) => k.slug);
    expect(hitungBidang(semua, 800, 380, false)).toEqual(hitungBidang(null, 800, 380, false));
  });
});

describe("formatJutaTepat", () => {
  it("menulis pendek hanya bila angkanya tidak berubah", () => {
    expect(formatJutaTepat(500, "id")).toBe("Rp500 juta");
    expect(formatJutaTepat(1500, "id")).toBe("Rp1,5 miliar");
    expect(formatJutaTepat(1234, "id").replace(/\s/g, "")).toBe("Rp1.234.000.000");
  });
});
