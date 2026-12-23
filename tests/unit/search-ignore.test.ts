import { describe, expect, it } from "vitest";
import { applyIgnore } from "@/lib/search/apply-ignore";
import type { ParsedQuery } from "@/lib/search/parse-query";

const parsed = (): ParsedQuery => ({
  sectors: ["perikanan", "industri"],
  districts: ["gunung-damar"],
  minJuta: 200,
  maxJuta: 800,
  residual: "lahan",
  detected: [
    { type: "sector", value: "perikanan", text: "perikanan" },
    { type: "sector", value: "industri", text: "kawasan industri" },
    { type: "district", value: "gunung-damar", text: "kecamatan gunung damar" },
    { type: "min", value: 200, text: "minimal 200 juta" },
    { type: "max", value: 800, text: "maksimal 800 juta" },
  ],
});

describe("applyIgnore", () => {
  it("tanpa pengabaian: semua token aktif dan diberi key", () => {
    const r = applyIgnore(parsed(), []);
    expect(r.detected.map((d) => d.key)).toEqual([
      "sektor:perikanan",
      "sektor:industri",
      "kecamatan:gunung-damar",
      "min",
      "maks",
    ]);
    expect(r).toMatchObject({ sectors: ["perikanan", "industri"], minJuta: 200, maxJuta: 800, residual: "lahan" });
  });

  it("mengabaikan sektor mengembalikan teksnya ke residual", () => {
    const r = applyIgnore(parsed(), ["sektor:industri"]);
    expect(r.sectors).toEqual(["perikanan"]);
    expect(r.residual).toBe("lahan kawasan industri");
    expect(r.detected.some((d) => d.key === "sektor:industri")).toBe(false);
  });

  it("mengabaikan kecamatan mengembalikan nama tanpa awalan 'kecamatan'", () => {
    const r = applyIgnore(parsed(), ["kecamatan:gunung-damar"]);
    expect(r.districts).toEqual([]);
    expect(r.residual).toBe("lahan gunung damar");
  });

  it("mengabaikan min/maks membuang nilainya dan teksnya", () => {
    const r = applyIgnore(parsed(), ["min", "maks"]);
    expect(r.minJuta).toBeUndefined();
    expect(r.maxJuta).toBeUndefined();
    expect(r.residual).toBe("lahan");
    expect(r.detected.map((d) => d.key)).toEqual(["sektor:perikanan", "sektor:industri", "kecamatan:gunung-damar"]);
  });

  it("residual kosong + sektor diabaikan → spasi rapi", () => {
    const r = applyIgnore(
      { sectors: ["pertanian"], districts: [], residual: "", detected: [{ type: "sector", value: "pertanian", text: "pertanian" }] },
      ["sektor:pertanian"],
    );
    expect(r.residual).toBe("pertanian");
    expect(r.sectors).toEqual([]);
  });

  it("entri tak dikenal diabaikan tanpa error", () => {
    const r = applyIgnore(parsed(), ["sektor:tidak-ada", "xyz", "", "kecamatan:"]);
    expect(r.detected).toHaveLength(5);
    expect(r.residual).toBe("lahan");
    expect(() => applyIgnore(parsed(), undefined as unknown as string[])).not.toThrow();
  });

  it("tidak mengubah objek masukan", () => {
    const input = parsed();
    const snapshot = structuredClone(input);
    applyIgnore(input, ["sektor:perikanan", "min", "kecamatan:gunung-damar"]);
    expect(input).toEqual(snapshot);
    expect(input.detected[0]).not.toHaveProperty("key");
  });
});
