import { describe, expect, it } from "vitest";
import { KOLOM, kolomSah, panjangPesan, punyaTopik, ubahTopik } from "@/lib/inquiry/periksa";
import { rapiKode } from "@/lib/inquiry/kode";
import { selisihHari, tanggalTahap } from "@/lib/inquiry/tahap";
import { generateTrackingCode } from "@/lib/tracking-code";
import { inquirySubmitSchema } from "@/lib/validation/inquiry";

describe("pemeriksaan di browser sama dengan skema server", () => {
  const email = [
    "a@b.co", "nama@contoh.com", " NAMA@Contoh.com ", "a.b+c@d-e.co.id", "o'neil@contoh.id",
    "", "nama", "nama@contoh", "a..b@c.com", ".a@b.com", "a.@b.com", "a b@c.com", "a@-b.com",
    "a@b.c", "é@b.com", "a@b..com", `${"a".repeat(185)}@b.com`, `${"a".repeat(184)}@b.com`,
  ];
  const panjang = (daftar: number[]) =>
    daftar.flatMap((n) => ["x".repeat(n), ` ${"x".repeat(n)} `, " ".repeat(n)]);
  const contoh: Record<(typeof KOLOM)[number], string[]> = {
    email,
    name: panjang([0, 1, 2, 120, 121]),
    phone: panjang([0, 1, 30, 31]),
    organization: panjang([0, 1, 150, 151]),
    message: panjang([0, 9, 10, 2000, 2001]),
    consent: ["on", ""],
  };
  for (const kolom of KOLOM) {
    it(kolom, () => {
      for (const v of contoh[kolom]) {
        const server = inquirySubmitSchema.shape[kolom].safeParse(
          kolom === "consent" ? v === "on" : v,
        ).success;
        expect(kolomSah(kolom, v), JSON.stringify(v)).toBe(server);
      }
    });
  }

  it("menghitung baris baru seperti yang dikirim browser", () => {
    expect(panjangPesan("a\nb")).toBe(4);
    expect(kolomSah("message", `${"x".repeat(1998)}\ny`)).toBe(false);
  });
});

describe("tombol topik", () => {
  const A = "Bagaimana status lahannya?";
  const B = "Izin apa saja yang perlu disiapkan?";

  it("menambah di pesan kosong, lalu mengambilnya kembali", () => {
    expect(ubahTopik("", A)).toBe(A);
    expect(ubahTopik(A, A)).toBe("");
  });

  it("tidak mengubah tulisan pengunjung, termasuk baris kosong dan spasi", () => {
    for (const tulisan of ["Halo", "Halo\n\nSaya  tertarik.", "  Halo\n"]) {
      const jadi = ubahTopik(tulisan, A);
      expect(punyaTopik(jadi, A)).toBe(true);
      expect(jadi.startsWith(tulisan)).toBe(true);
      expect(ubahTopik(jadi, A).trimEnd()).toBe(tulisan.trimEnd());
    }
  });

  it("mengambil topik di tengah tanpa menyentuh yang lain", () => {
    expect(ubahTopik(`${A}\nTulisan saya\n${B}`, A)).toBe(`Tulisan saya\n${B}`);
  });

  it("sambungan pengunjung di baris yang sama tetap ada saat topiknya diambil", () => {
    const tulisan = `${A} Lahan di utara.`;
    expect(punyaTopik(tulisan, A)).toBe(true);
    expect(ubahTopik(tulisan, A)).toBe("Lahan di utara.");
  });
});

describe("rapiKode", () => {
  it("merapikan ketikan dan tempelan", () => {
    expect(rapiKode("inv7v8nk4butu")).toBe("INV-7V8N-K4BU-TU");
    expect(rapiKode(" INV 7V8N K4BU TU ")).toBe("INV-7V8N-K4BU-TU");
    expect(rapiKode("7v8n-k4bu-tu")).toBe("INV-7V8N-K4BU-TU");
    expect(rapiKode("INV-7V8N-K4BU-TUxx")).toBe("INV-7V8N-K4BU-TU");
  });
  it("bisa diketik dan dihapus huruf demi huruf", () => {
    expect(["", "i", "in", "inv", "inv7"].map(rapiKode)).toEqual(["", "I", "IN", "INV", "INV-7"]);
    expect(rapiKode("INV-7V8N-")).toBe("INV-7V8N");
  });
  it("tidak mengubah kode asli", () => {
    for (let i = 0; i < 50; i += 1) {
      const kode = generateTrackingCode();
      expect(rapiKode(kode)).toBe(kode);
    }
  });
});

describe("tahap inquiry", () => {
  const ev = (toStatus: "NEW" | "IN_PROGRESS" | "REPLIED" | "DONE" | null, createdAt: string) => ({
    type: "STATUS_CHANGED",
    toStatus,
    createdAt,
  });
  it("memakai kejadian pertama tiap tahap dan mengosongkan yang dilewati", () => {
    const k = [ev("NEW", "a"), ev("IN_PROGRESS", "b"), ev("REPLIED", "c"), ev("REPLIED", "d")];
    expect(tanggalTahap("REPLIED", "x", k)).toEqual(["x", "b", "c", null]);
    expect(tanggalTahap("DONE", "x", [ev("DONE", "e")])).toEqual(["x", null, null, "e"]);
    expect(tanggalTahap("NEW", "x", k)).toEqual(["x", null, null, null]);
  });
  it("menghitung hari kalender, bukan 24 jam", () => {
    const t = (hari: number, jam: number) => new Date(2026, 9, hari, jam).toISOString();
    expect(selisihHari(t(5, 23), t(6, 1))).toBe(1);
    expect(selisihHari(t(5, 1), t(5, 23))).toBe(0);
    expect(selisihHari(t(5, 5), t(8, 5))).toBe(3);
  });
});
