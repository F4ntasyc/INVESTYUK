import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ARTIKEL, gambarArtikel, lanjutArtikel } from "@/config/artikel";
import { TAUTAN_FAQ } from "@/config/faq";
import { cocokSemua, pecahTanda } from "@/lib/tanda";
import en from "../../messages/features/en/content.json";
import id from "../../messages/features/id/content.json";
import { articles } from "../../prisma/seed-data/articles";
import { faqs } from "../../prisma/seed-data/faqs";

describe("penandaan kata", () => {
  const cocok = (teks: string, cari: string) =>
    pecahTanda(teks, cari).filter((p) => p.cocok).map((p) => p.teks);

  it("menandai semua kata tanpa mengubah teksnya", () => {
    expect(cocok("Kode tracking dan kode akses", "KODE akses")).toEqual(["Kode", "kode", "akses"]);
    for (const cari of ["a", "kode a", "(", ".*", "[", "\\", "<b>", "$&"]) {
      const teks = "Kode (a.b) <b>tebal</b> [1] \\ $&";
      expect(pecahTanda(teks, cari).map((p) => p.teks).join("")).toBe(teks);
    }
  });
  it("tanda baca dicari apa adanya", () => {
    expect(cocok("a.b axb", "a.b")).toEqual(["a.b"]);
    expect(cocok("aman", ".*")).toEqual([]);
  });
  it("kata yang lebih panjang didahulukan", () => {
    expect(cocok("investasi", "invest investasi")).toEqual(["investasi"]);
  });
  it("kosong berarti semua cocok tanpa tanda", () => {
    expect(cocokSemua("apa pun", "  ")).toBe(true);
    expect(pecahTanda("apa pun", " ")).toEqual([{ teks: "apa pun", cocok: false }]);
    expect(cocokSemua("Kode tracking", "tracking hilang")).toBe(false);
  });
});

describe("peta artikel dan tautan FAQ", () => {
  it("semua artikel seed punya gambar, dan fotonya ada", () => {
    expect(Object.keys(ARTIKEL).sort()).toEqual(articles.map((a) => a.slug).sort());
    for (const [slug, isi] of Object.entries(ARTIKEL)) {
      const { foto } = gambarArtikel(slug);
      expect(Boolean(foto), slug).toBe(Boolean(isi.foto));
      if (foto) expect(existsSync(`public${foto}`), foto).toBe(true);
      for (const m of [id, en]) expect(m.content.education.next).toHaveProperty(isi.lanjut.teks);
    }
  });
  it("artikel baru memakai ilustrasi umum", () => {
    expect(gambarArtikel("artikel-baru")).toEqual({ foto: null, ilustrasi: "titik" });
    expect(lanjutArtikel("artikel-baru").href).toBe("/peluang");
  });
  it("tautan FAQ menunjuk pertanyaan yang ada", () => {
    const pertanyaan = faqs.map((f) => f.questionId);
    for (const [p, { teks }] of Object.entries(TAUTAN_FAQ)) {
      expect(pertanyaan).toContain(p);
      for (const m of [id, en]) expect(m.content.faq.links).toHaveProperty(teks);
    }
  });
});
