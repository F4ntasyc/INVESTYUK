import { describe, expect, it } from "vitest";
import { districts } from "../../prisma/seed-data/districts";
import { sectors } from "../../prisma/seed-data/sectors";
import { COMMON_WORDS } from "@/lib/search/common-words";
import { parseSearchQuery, type SearchDictionary } from "@/lib/search/parse-query";
import { SECTOR_SYNONYMS } from "@/lib/search/synonyms";

// Kamus seed asli + kosakata yang memuat kata-kata "penarik" dari kata umum.
const dict: SearchDictionary = {
  sectors: sectors.map((s) => ({
    slug: s.slug,
    names: [s.nameId, s.nameEn, s.slug, ...(SECTOR_SYNONYMS[s.slug] ?? [])],
  })),
  districts: districts.map((d) => ({ slug: d.slug, names: [d.name, d.slug] })),
  vocabulary: ["tambak", "pasar", "warga", "surya", "udang", "perah", "pantai", "hotel", "resort", "lahan"],
};

const parse = (q: string) => parseSearchQuery(q, dict);

describe("kata umum tidak dikoreksi", () => {
  it.each([
    ["tampak", "tambak"],
    ["pasir", "pasar"],
    ["harga", "warga"],
    ["surga", "surya"],
    ["utang", "udang"],
    ["perahu", "perah"],
    ["pantau", "pantai"],
    ["motel", "hotel"],
    ["report", "resort"],
  ])("%s tidak menjadi %s", (q) => {
    const r = parse(q);
    expect(r.corrections).toBeUndefined();
    expect(r.residual).toBe(q);
    expect(r.sectors).toEqual([]);
    expect(r.districts).toEqual([]);
  });

  it("kontrol: typo yang bukan kata umum tetap dikoreksi sebagai kata kunci", () => {
    const r = parse("udnag");
    expect(r.residual).toBe("udang");
    expect(r.corrections).toEqual([{ from: "udnag", to: "udang", kind: "keyword" }]);
  });
});

describe("regresi: typo domain tetap dikoreksi bersama kosakata di atas", () => {
  it.each([
    ["perikanam", "perikanan"],
    ["pertainan", "pertanian"],
  ])("%s → sektor %s", (q, slug) => {
    const r = parse(q);
    expect(r.sectors).toEqual([slug]);
    expect(r.corrections).toEqual([{ from: q, to: slug, kind: "sector" }]);
  });

  it("kecamatan ujung damar → gunung-damar", () => {
    const r = parse("kecamatan ujung damar");
    expect(r.districts).toEqual(["gunung-damar"]);
    expect(r.residual).toBe("");
    expect(r.corrections).toEqual([{ from: "ujung damar", to: "gunung damar", kind: "district" }]);
  });
});

describe("kecocokan persis tidak terpengaruh", () => {
  it("pasar → Perdagangan, hotel → Pariwisata", () => {
    const pasar = parse("pasar");
    expect(pasar.sectors).toEqual(["perdagangan"]);
    expect(pasar.corrections).toBeUndefined();
    const hotel = parse("hotel");
    expect(hotel.sectors).toEqual(["pariwisata"]);
    expect(hotel.corrections).toBeUndefined();
  });
});

describe("penjaga kualitas COMMON_WORDS", () => {
  const words = [...COMMON_WORDS];

  it("huruf kecil a-z, panjang >= 5, tanpa duplikat", () => {
    expect(words.filter((w) => !/^[a-z]{5,}$/.test(w))).toEqual([]);
    expect(new Set(words).size).toBe(words.length);
    expect(words.length).toBeGreaterThanOrEqual(200);
  });

  it("memuat kata wajib (>= 5 huruf)", () => {
    const required = [
      "tampak", "terlihat", "pasir", "harga", "surga", "utang", "perahu", "pantau", "motel",
      "report", "tempat", "lokasi", "bangun", "kembang", "dekat", "murah", "besar", "kecil",
      "bagus", "ramai",
    ];
    expect(required.filter((w) => !COMMON_WORDS.has(w))).toEqual([]);
  });

  it("tidak beririsan dengan nama/sinonim sektor dan kecamatan (termasuk tiap katanya)", () => {
    const names = [
      ...sectors.flatMap((s) => [s.nameId, s.nameEn, s.slug]),
      ...districts.flatMap((d) => [d.name, d.slug]),
      ...Object.values(SECTOR_SYNONYMS).flat(),
      "investasi",
      "peluang",
      "kecamatan",
    ];
    const tokens = new Set(
      names.flatMap((n) => [n.toLowerCase(), ...n.toLowerCase().split(/[\s-]+/)]),
    );
    expect(words.filter((w) => tokens.has(w))).toEqual([]);
  });
});
