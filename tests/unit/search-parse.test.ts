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

const dict: SearchDictionary = {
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

const parse = (q: string) => parseSearchQuery(q, dict);

describe("parseSearchQuery", () => {
  it("lahan perikanan di bawah 500 juta", () => {
    const r = parse("Lahan perikanan di bawah 500 juta");
    expect(r.sectors).toEqual(["perikanan"]);
    expect(r.maxJuta).toBe(500);
    expect(r.minJuta).toBeUndefined();
    expect(r.residual).toBe("lahan");
    expect(r.detected).toEqual([
      { type: "sector", value: "perikanan", text: "perikanan" },
      { type: "max", value: 500, text: "di bawah 500 juta" },
    ]);
  });

  it("menemukan lebih dari satu sektor", () => {
    const r = parse("Pabrik pengolahan hasil pertanian");
    expect(r.sectors.sort()).toEqual(["industri", "pertanian"]);
    expect(r.residual).toBe("hasil");
  });

  it("pantai tidak dipetakan ke sektor", () => {
    const r = parse("Investasi pariwisata di pantai");
    expect(r.sectors).toEqual(["pariwisata"]);
    expect(r.districts).toEqual([]);
    expect(r.residual).toBe("pantai");
  });

  it("frasa terpanjang diprioritaskan", () => {
    const r = parse("Kawasan industri");
    expect(r.sectors).toEqual(["industri"]);
    expect(r.residual).toBe("");
    expect(r.detected).toHaveLength(1);
    expect(r.detected[0].text).toBe("kawasan industri");
  });

  it("parser angka miliar/juta", () => {
    expect(parse("di atas 1,5 miliar").minJuta).toBe(1500);
    expect(parse("1.5 miliar").maxJuta).toBe(1500);
    expect(parse("1.500 juta").maxJuta).toBe(1500);
    expect(parse("2 milyar").maxJuta).toBe(2000);
    expect(parse("500jt").maxJuta).toBe(500);
    expect(parse("rp500 jt").maxJuta).toBe(500);
    expect(parse("rp 500.000.000").maxJuta).toBe(500);
    expect(parse("di atas 1,5 miliar").residual).toBe("");
  });

  it("angka tanpa kata penunjuk dianggap batas maksimal", () => {
    const r = parse("pabrik 500 juta");
    expect(r.maxJuta).toBe(500);
    expect(r.minJuta).toBeUndefined();
    expect(r.sectors).toEqual(["industri"]);
  });

  it("batas minimal dan maksimal sekaligus", () => {
    const r = parse("minimal 200 juta maksimal 800 juta");
    expect(r.minJuta).toBe(200);
    expect(r.maxJuta).toBe(800);
    expect(r.residual).toBe("");
  });

  it("rentang antara X dan Y / X - Y", () => {
    expect(parse("antara 200 juta dan 1 miliar")).toMatchObject({ minJuta: 200, maxJuta: 1000 });
    expect(parse("200 - 500 juta")).toMatchObject({ minJuta: 200, maxJuta: 500, residual: "" });
  });

  it("bahasa Inggris", () => {
    const a = parse("fishery under 500 million");
    expect(a.sectors).toEqual(["perikanan"]);
    expect(a.maxJuta).toBe(500);
    expect(a.residual).toBe("");

    const b = parse("tourism above 1 billion");
    expect(b.sectors).toEqual(["pariwisata"]);
    expect(b.minJuta).toBe(1000);
    expect(b.maxJuta).toBeUndefined();
  });

  it("kecamatan dengan dan tanpa kata 'kecamatan'", () => {
    const a = parse("kecamatan Gunung Damar");
    expect(a.districts).toEqual(["gunung-damar"]);
    expect(a.residual).toBe("");
    expect(a.detected[0]).toEqual({ type: "district", value: "gunung-damar", text: "kecamatan gunung damar" });

    expect(parse("gunung damar").districts).toEqual(["gunung-damar"]);
    expect(parse("lahan di Kec. Pantai Karang Biru")).toMatchObject({
      districts: ["pantai-karang-biru"],
      sectors: [],
      residual: "lahan",
    });
  });

  it("kueri kosong atau tanpa kecocokan tidak melempar", () => {
    const empty = { sectors: [], districts: [], residual: "", detected: [] };
    expect(parse("")).toEqual(empty);
    expect(parse("   ")).toEqual(empty);
    expect(parse("!!! ???")).toEqual(empty);
    const none = parse("sesuatu yang aneh xyz");
    expect(none).toEqual({ sectors: [], districts: [], residual: "sesuatu aneh xyz", detected: [] });
    expect(() => parseSearchQuery(undefined as unknown as string, dict)).not.toThrow();
    expect(() => parseSearchQuery("ikan", undefined as unknown as SearchDictionary)).not.toThrow();
  });

  it("angka polos tanpa satuan tidak dianggap nilai investasi", () => {
    const r = parse("lahan 08123456789");
    expect(r.maxJuta).toBeUndefined();
    expect(r.residual).toBe("lahan 08123456789");
  });

  it("satu kata sektor saja", () => {
    const r = parse("pertanian");
    expect(r.sectors).toEqual(["pertanian"]);
    expect(r.residual).toBe("");
  });
});
