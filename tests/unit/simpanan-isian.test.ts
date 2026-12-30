import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bacaIsian, hapusIsian, simpanIsian } from "@/lib/inquiry/simpanan-isian";

const KUNCI = "investyuk:isian-inquiry";
const ISIAN = {
  message: "Baris satu\nBaris dua",
  name: "Penguji",
  email: "penguji@contoh.com",
  phone: "0812",
  organization: "PT Contoh",
};

function formulir() {
  const data = new FormData();
  for (const [k, v] of Object.entries(ISIAN)) data.append(k, v);
  data.append("consent", "on");
  data.append("website", "jebakan");
  data.append("cf-turnstile-response", "token");
  data.append("renderedAt", "123");
  return data;
}

afterEach(() => vi.unstubAllGlobals());

describe("simpanan isian inquiry", () => {
  let isi: Map<string, string>;
  beforeEach(() => {
    isi = new Map();
    vi.stubGlobal("window", {
      sessionStorage: {
        getItem: (k: string) => isi.get(k) ?? null,
        setItem: (k: string, v: string) => isi.set(k, v),
        removeItem: (k: string) => isi.delete(k),
      },
    });
  });

  it("menyimpan lalu memulihkan isian dan peluang", () => {
    simpanIsian(formulir(), "sentra-kopi");
    expect(bacaIsian()).toEqual({ ...ISIAN, opportunitySlug: "sentra-kopi" });
  });

  it("tidak menyimpan persetujuan, jebakan spam, CAPTCHA, dan waktu mulai", () => {
    simpanIsian(formulir(), "none");
    expect(Object.keys(JSON.parse(isi.get(KUNCI)!)).sort()).toEqual(
      [...Object.keys(ISIAN), "opportunitySlug"].sort(),
    );
  });

  it("kosong sebelum ada simpanan dan sesudah dihapus", () => {
    expect(bacaIsian()).toBeNull();
    simpanIsian(formulir(), "none");
    hapusIsian();
    expect(isi.size).toBe(0);
    expect(bacaIsian()).toBeNull();
  });

  it("mengabaikan simpanan yang rusak", () => {
    for (const rusak of ["{", "3", '"teks"', "null"]) {
      isi.set(KUNCI, rusak);
      expect(bacaIsian(), rusak).toBeNull();
    }
    isi.set(KUNCI, JSON.stringify({ name: 5, email: "a@b.co", consent: "on" }));
    expect(bacaIsian()).toEqual({ email: "a@b.co" });
  });
});

describe("sessionStorage ditolak browser", () => {
  const tolak = () => {
    throw new DOMException("ditolak", "SecurityError");
  };
  const periksa = () => {
    expect(() => simpanIsian(formulir(), "none")).not.toThrow();
    expect(bacaIsian()).toBeNull();
    expect(() => hapusIsian()).not.toThrow();
  };

  it("saat penyimpanannya tidak boleh diakses", () => {
    vi.stubGlobal("window", Object.defineProperty({}, "sessionStorage", { get: tolak }));
    periksa();
  });

  it("saat membaca, menulis, atau menghapus gagal", () => {
    vi.stubGlobal("window", { sessionStorage: { getItem: tolak, setItem: tolak, removeItem: tolak } });
    periksa();
  });
});
