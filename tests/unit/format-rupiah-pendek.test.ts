import { describe, expect, it } from "vitest";
import { formatRupiahPendek, pecahRupiah } from "@/lib/format";

describe("formatRupiahPendek", () => {
  it.each([
    [2_980_000_000_000, "Rp2,98 triliun", "IDR 2.98 trillion"],
    [4_800_000_000, "Rp4,8 miliar", "IDR 4.8 billion"],
    [350_000_000, "Rp350 juta", "IDR 350 million"],
    // tanpa nol di belakang
    [1_500_000_000_000, "Rp1,5 triliun", "IDR 1.5 trillion"],
    [2_000_000_000_000, "Rp2 triliun", "IDR 2 trillion"],
    [60_000_000_000, "Rp60 miliar", "IDR 60 billion"],
    [1_234_000_000_000_000, "Rp1.234 triliun", "IDR 1,234 trillion"],
  ])("%d", (nilai, id, en) => {
    expect(formatRupiahPendek(BigInt(nilai), "id")).toBe(id);
    expect(formatRupiahPendek(BigInt(nilai), "en")).toBe(en);
  });

  it.each([
    [999_490_000, "Rp999 juta"],
    [999_500_000, "Rp1 miliar"],
    [999_960_000, "Rp1 miliar"],
    [1_000_000_000, "Rp1 miliar"],
    [999_940_000_000, "Rp999,9 miliar"],
    [999_950_000_000, "Rp1 triliun"],
    [999_999_999_999, "Rp1 triliun"],
  ])("naik satuan saat pembulatan mencapai seribu: %d", (nilai, hasil) => {
    expect(formatRupiahPendek(BigInt(nilai), "id")).toBe(hasil);
  });

  it("menulis lengkap nilai di bawah satu juta", () => {
    expect(formatRupiahPendek(BigInt(999_999), "id")).toBe("Rp999.999");
    expect(formatRupiahPendek(BigInt(0), "en")).toBe("IDR 0");
  });

  it("memisahkan awalan, angka, dan satuan untuk angka besar", () => {
    expect(pecahRupiah(BigInt(2_980_000_000_000), "id")).toEqual({
      awalan: "Rp",
      angka: "2,98",
      satuan: "triliun",
    });
  });
});
