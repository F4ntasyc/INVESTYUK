import { describe, expect, it } from "vitest";
import { parseSearchQuery, type SearchDictionary } from "@/lib/search/parse-query";
import { SECTOR_SYNONYMS } from "@/lib/search/synonyms";

const sectorNames: Record<string, [string, string]> = {
  pertanian: ["Pertanian", "Agriculture"],
  perikanan: ["Perikanan", "Fisheries"],
  pariwisata: ["Pariwisata", "Tourism"],
  industri: ["Industri", "Industry"],
  perdagangan: ["Perdagangan", "Trade"],
  energi: ["Energi", "Energy"],
  "ekonomi-kreatif": ["Ekonomi Kreatif", "Creative Economy"],
};

const base: SearchDictionary = {
  sectors: Object.entries(sectorNames).map(([slug, names]) => ({
    slug,
    names: [...names, slug, ...(SECTOR_SYNONYMS[slug] ?? [])],
  })),
  districts: [
    { slug: "gunung-damar", names: ["Gunung Damar", "gunung-damar"] },
    { slug: "muara-sentosa", names: ["Muara Sentosa", "muara-sentosa"] },
    { slug: "pantai-karang-biru", names: ["Pantai Karang Biru", "pantai-karang-biru"] },
  ],
};

const dict: SearchDictionary = {
  ...base,
  vocabulary: ["lahan", "tambak", "udang", "kolam", "pasir", "pesisir", "jalan", "desa", "akses", "pantai"],
};

const parse = (q: string, d: SearchDictionary = dict) => parseSearchQuery(q, d);

describe("koreksi typo kamus sektor/kecamatan", () => {
  it.each(["perikanam", "perikana", "perikaan"])("%s → perikanan", (q) => {
    const r = parse(q);
    expect(r.sectors).toEqual(["perikanan"]);
    expect(r.residual).toBe("");
    expect(r.corrections).toEqual([{ from: q, to: "perikanan", kind: "sector" }]);
    expect(r.detected).toEqual([
      { type: "sector", value: "perikanan", text: q, corrected: { to: "perikanan" } },
    ]);
  });

  it("transposisi: pertainan → pertanian", () => {
    const r = parse("pertainan");
    expect(r.sectors).toEqual(["pertanian"]);
    expect(r.corrections?.[0]).toMatchObject({ from: "pertainan", to: "pertanian", kind: "sector" });
  });

  it("kecamatan ujung damar → gunung-damar (awalan tetap melekat)", () => {
    const r = parse("kecamatan ujung damar");
    expect(r.districts).toEqual(["gunung-damar"]);
    expect(r.residual).toBe("");
    expect(r.detected[0]).toEqual({
      type: "district",
      value: "gunung-damar",
      text: "kecamatan ujung damar",
      corrected: { to: "gunung damar" },
    });
    expect(r.corrections).toEqual([{ from: "ujung damar", to: "gunung damar", kind: "district" }]);

    expect(parse("ujung damar").districts).toEqual(["gunung-damar"]);
  });

  it("typo + angka: lahan perikana di bawah 500 juta", () => {
    const r = parse("lahan perikana di bawah 500 juta");
    expect(r.sectors).toEqual(["perikanan"]);
    expect(r.maxJuta).toBe(500);
    expect(r.residual).toBe("lahan");
    expect(r.corrections).toHaveLength(1);
  });

  it("kecocokan persis tidak dicuri jendela fuzzy", () => {
    const r = parse("perikanan pertainan");
    expect(r.sectors).toEqual(["perikanan", "pertanian"]);
    expect(r.corrections).toEqual([{ from: "pertainan", to: "pertanian", kind: "sector" }]);
  });
});

describe("koreksi kata kunci dari kosakata", () => {
  it("pesisr → pesisir di residual", () => {
    const r = parse("lahan pesisr");
    expect(r.residual).toBe("lahan pesisir");
    expect(r.corrections).toEqual([{ from: "pesisr", to: "pesisir", kind: "keyword" }]);
    expect(r.sectors).toEqual([]);
  });

  it("tanpa kosakata: tidak ada koreksi kata kunci", () => {
    const r = parse("lahan pesisr", base);
    expect(r.residual).toBe("lahan pesisr");
    expect(r.corrections).toBeUndefined();
  });

  it("potongan kata nyata tidak dikoreksi", () => {
    const r = parse("pesis");
    expect(r.residual).toBe("pesis");
    expect(r.corrections).toBeUndefined();
  });
});

describe("pengaman (negatif)", () => {
  it("kata nyata di kosakata tidak dikoreksi: pasir tidak menjadi pasar", () => {
    const r = parse("lahan pasir");
    expect(r.sectors).toEqual([]);
    expect(r.residual).toBe("lahan pasir");
    expect(r.corrections).toBeUndefined();
    // Tanpa "pasir" di kosakata pun tidak dikoreksi: "pasar" (5 huruf) hanya cocok persis.
    expect(parse("lahan pasir", base).sectors).toEqual([]);
  });

  it.each([
    ["pasir", "pasar"],
    ["motel", "hotel"],
    ["utang", "udang"],
    ["surga", "surya"],
    ["tampak", "tambak"],
    ["report", "resort"],
  ])("frasa kamus < 7 huruf hanya cocok persis: %s tidak menjadi %s", (q) => {
    // Kamus tanpa kosakata: yang mencegah koreksi adalah batas panjang frasa.
    const r = parse(q, base);
    expect(r.sectors).toEqual([]);
    expect(r.districts).toEqual([]);
    expect(r.residual).toBe(q);
    expect(r.corrections).toBeUndefined();
  });

  it("sinonim 6 huruf yang diketik benar tetap cocok persis: tambak, resort", () => {
    const tambak = parse("tambak", base);
    expect(tambak.sectors).toEqual(["perikanan"]);
    expect(tambak.corrections).toBeUndefined();
    const resort = parse("resort", base);
    expect(resort.sectors).toEqual(["pariwisata"]);
    expect(resort.corrections).toBeUndefined();
  });

  it("sinonim pendek tetap cocok persis tanpa koreksi: hotel, kebun", () => {
    const hotel = parse("hotel", base);
    expect(hotel.sectors).toEqual(["pariwisata"]);
    expect(hotel.corrections).toBeUndefined();
    const kebun = parse("kebun", base);
    expect(kebun.sectors).toEqual(["pertanian"]);
    expect(kebun.corrections).toBeUndefined();
  });

  it("typo pada frasa pendek tidak dikoreksi ke sektor: udnag tidak menjadi sinonim udang", () => {
    const r = parse("tambak udnag", base);
    expect(r.sectors).toEqual(["perikanan"]); // dari "tambak" (persis)
    expect(r.residual).toBe("udnag");
    expect(r.corrections).toBeUndefined();
    // Bila "udang" ada di kosakata, jalur kata kunci (≥ 5 huruf, di luar batas frasa)
    // tetap mengoreksinya, tetapi hanya sebagai kata kunci, bukan filter sektor.
    const withVocab = parse("tambak udnag");
    expect(withVocab.sectors).toEqual(["perikanan"]);
    expect(withVocab.residual).toBe("udang");
    expect(withVocab.corrections).toEqual([{ from: "udnag", to: "udang", kind: "keyword" }]);
  });

  it("kata < 5 huruf tidak dikoreksi", () => {
    const r = parse("ikam");
    expect(r.sectors).toEqual([]);
    expect(r.residual).toBe("ikam");
    expect(r.corrections).toBeUndefined();
  });

  it("angka dan satuan tidak dikoreksi", () => {
    expect(parse("di bawah 500 juta").corrections).toBeUndefined();
    expect(parse("di bawah 500 juta").maxJuta).toBe(500);
    const unit = parse("miliar");
    expect(unit.corrections).toBeUndefined();
    expect(unit.residual).toBe("miliar");
    const digits = parse("123456789");
    expect(digits.corrections).toBeUndefined();
    expect(digits.residual).toBe("123456789");
  });

  it("dua kandidat setara dengan slug berbeda → tidak dikoreksi", () => {
    const tie: SearchDictionary = {
      sectors: [
        { slug: "manggis", names: ["manggis"] },
        { slug: "manggus", names: ["manggus"] },
      ],
      districts: [],
      vocabulary: [],
    };
    const r = parse("manggas", tie);
    expect(r.sectors).toEqual([]);
    expect(r.residual).toBe("manggas");
    expect(r.corrections).toBeUndefined();
    // Kontrol: dengan satu kandidat saja, kata yang sama memang dikoreksi.
    const single: SearchDictionary = { ...tie, sectors: [tie.sectors[0]] };
    expect(parse("manggas", single).sectors).toEqual(["manggis"]);
  });

  it("fuzzy:false → tanpa koreksi, sama dengan perilaku lama", () => {
    for (const q of ["perikanam", "kecamatan ujung damar", "lahan pesisr", "pertainan"]) {
      const r = parseSearchQuery(q, dict, { fuzzy: false });
      expect(r.corrections).toBeUndefined();
      expect(r.sectors).toEqual([]);
      expect(r.districts).toEqual([]);
      expect(r.detected.some((d) => d.corrected)).toBe(false);
    }
    expect(parseSearchQuery("lahan perikana", dict, { fuzzy: false }).residual).toBe("lahan perikana");
    for (const q of ["Lahan perikanan di bawah 500 juta", "kecamatan Gunung Damar", "pariwisata di pantai"]) {
      expect(parseSearchQuery(q, dict, { fuzzy: false })).toEqual(parse(q));
    }
  });

  it("tanpa kecocokan tidak melempar; corrections hanya ada bila ada koreksi", () => {
    expect(() => parse("zzzzzz qqqqqq 99 %%%")).not.toThrow();
    const none = parse("sesuatu yang aneh xyz");
    expect(none).not.toHaveProperty("corrections");
    expect(parse("")).toEqual({ sectors: [], districts: [], residual: "", detected: [] });
    expect(() => parseSearchQuery("perikanam", undefined as unknown as SearchDictionary)).not.toThrow();
    expect(() =>
      parseSearchQuery("perikanam", { ...dict, vocabulary: undefined as unknown as string[] }),
    ).not.toThrow();
  });
});
