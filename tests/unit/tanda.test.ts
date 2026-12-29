import { describe, expect, it } from "vitest";
import { faktaUtama, tandaPilihan } from "@/lib/recommend/tanda";

const MILIAR = 1_000_000_000;
const peluang = (miliar: number) => ({
  sectorSlug: "perikanan",
  districtSlug: "teluk-biru",
  investmentValue: BigInt(Math.round(miliar * MILIAR)),
});

describe("tandaPilihan", () => {
  it("sesuai di semua pilihan", () => {
    expect(
      tandaPilihan(
        { sectors: ["perikanan"], districts: ["teluk-biru"], budget: "menengah" },
        peluang(5),
      ),
    ).toEqual([
      { kriteria: "sektor", status: "sesuai" },
      { kriteria: "modal", status: "sesuai" },
      { kriteria: "lokasi", status: "sesuai" },
    ]);
  });

  it("sektor dan lokasi lain", () => {
    expect(tandaPilihan({ sectors: ["energi"], districts: ["kota"] }, peluang(5))).toEqual([
      { kriteria: "sektor", status: "lain" },
      { kriteria: "lokasi", status: "lain" },
    ]);
  });

  const modal = (budget: "kecil" | "menengah" | "besar", miliar: number) =>
    tandaPilihan({ budget }, peluang(miliar))[0].status;

  it("di atas modal, termasuk yang hampir masuk", () => {
    expect(modal("kecil", 1.2)).toBe("diAtas");
    expect(modal("menengah", 60)).toBe("diAtas");
  });

  it("di bawah kisaran modal", () => {
    expect(modal("menengah", 0.9)).toBe("diBawah");
    expect(modal("besar", 24)).toBe("diBawah");
  });

  it("tepat di batas masih sesuai", () => {
    expect(modal("kecil", 1)).toBe("sesuai");
    expect(modal("menengah", 1)).toBe("sesuai");
    expect(modal("menengah", 25)).toBe("sesuai");
    expect(modal("besar", 25)).toBe("sesuai");
  });

  it("pilihan kosong dan prioritas tidak diberi tanda", () => {
    expect(tandaPilihan({}, peluang(5))).toEqual([]);
    expect(tandaPilihan({ sectors: [], districts: [], priority: "roi" }, peluang(5))).toEqual([]);
  });

  it("beberapa sektor atau kecamatan: cukup salah satunya", () => {
    expect(
      tandaPilihan(
        { sectors: ["energi", "perikanan"], districts: ["kota", "teluk-biru"] },
        peluang(5),
      ).map((x) => x.status),
    ).toEqual(["sesuai", "sesuai"]);
    expect(tandaPilihan({ sectors: ["energi", "industri"] }, peluang(5))[0].status).toBe("lain");
  });
});

describe("faktaUtama", () => {
  const o = { estRoiPercent: 28.5, paybackYears: 3.6, jobsEstimate: 12 };

  it("mengikuti prioritas", () => {
    expect(faktaUtama("roi", o)).toEqual({ jenis: "roi", nilai: 28.5 });
    expect(faktaUtama("jobs", o)).toEqual({ jenis: "pekerja", nilai: 12 });
    expect(faktaUtama("payback", o)).toEqual({ jenis: "balikModal", nilai: 3.6 });
    expect(faktaUtama(undefined, o)).toEqual({ jenis: "balikModal", nilai: 3.6 });
  });

  it("tanpa data pekerja memakai balik modal", () => {
    expect(faktaUtama("jobs", { ...o, jobsEstimate: null }).jenis).toBe("balikModal");
  });
});
