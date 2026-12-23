import { describe, expect, it } from "vitest";
import { editDistance, fuzzyThreshold } from "@/lib/search/edit-distance";

describe("editDistance (OSA)", () => {
  it("identik = 0", () => {
    expect(editDistance("perikanan", "perikanan", 1)).toBe(0);
    expect(editDistance("", "", 0)).toBe(0);
  });

  it("substitusi, sisip, hapus = 1", () => {
    expect(editDistance("perikanam", "perikanan", 1)).toBe(1); // substitusi
    expect(editDistance("perikaan", "perikanan", 1)).toBe(1); // sisip
    expect(editDistance("perikanann", "perikanan", 1)).toBe(1); // hapus
  });

  it("tukar dua huruf bersebelahan = 1", () => {
    expect(editDistance("pertainan", "pertanian", 1)).toBe(1);
    expect(editDistance("ab", "ba", 1)).toBe(1);
  });

  it("jarak lebih dari satu", () => {
    expect(editDistance("ujung damar", "gunung damar", 2)).toBe(2);
    expect(editDistance("kitten", "sitting", 5)).toBe(3);
  });

  it("mengembalikan max + 1 bila melebihi batas", () => {
    expect(editDistance("ujung damar", "gunung damar", 1)).toBe(2);
    expect(editDistance("kitten", "sitting", 1)).toBe(2);
    expect(editDistance("abc", "abcdefgh", 2)).toBe(3); // selisih panjang
    expect(editDistance("pasar", "pabrik", 0)).toBe(1);
    expect(editDistance("", "abc", 1)).toBe(2);
  });
});

describe("fuzzyThreshold", () => {
  it("batas per panjang", () => {
    expect(fuzzyThreshold(4)).toBe(0);
    expect(fuzzyThreshold(5)).toBe(1);
    expect(fuzzyThreshold(9)).toBe(1);
    expect(fuzzyThreshold(10)).toBe(2);
    expect(fuzzyThreshold(14)).toBe(2);
    expect(fuzzyThreshold(15)).toBe(3);
    expect(fuzzyThreshold(0)).toBe(0);
  });
});
