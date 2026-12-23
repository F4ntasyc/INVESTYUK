import { describe, expect, it } from "vitest";
import { redactQuery } from "@/lib/search/redact";

describe("redactQuery", () => {
  it("menyamarkan email", () => {
    expect(redactQuery("hubungi budi.santoso@contoh.co.id ya")).toBe("hubungi [email] ya");
  });

  it("menyamarkan nomor telepon", () => {
    expect(redactQuery("wa 0812-3456-7890")).toBe("wa [telepon]");
    expect(redactQuery("telp +62 812 3456 7890 segera")).toBe("telp [telepon] segera");
    expect(redactQuery("081234567890")).toBe("[telepon]");
  });

  it("teks biasa tidak berubah", () => {
    expect(redactQuery("lahan perikanan di bawah 500 juta")).toBe("lahan perikanan di bawah 500 juta");
    expect(redactQuery("rp 1.500.000")).toBe("rp 1.500.000");
  });

  it("dipotong maksimal 500 karakter", () => {
    expect(redactQuery("a".repeat(800))).toHaveLength(500);
  });
});
