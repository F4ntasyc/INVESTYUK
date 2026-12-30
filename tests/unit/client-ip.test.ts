import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const kepala = vi.hoisted(() => ({ isi: new Headers() }));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => kepala.isi }));

const { getClientIp } = await import("@/lib/client-ip");
const { batasLogin, JATAH_BERSAMA, LOGIN_PER_ALAMAT, LOGIN_PER_EMAIL, rateLimitAlamat, resetBatasLogin } =
  await import("@/lib/rate-limit");

const dengan = (h: Record<string, string>) => {
  kepala.isi = new Headers(h);
};
let nomor = 0;
/** Email baru tiap tes, supaya hitungannya tidak terbawa. */
const emailBaru = () => `orang${++nomor}@contoh.test`;
/** Berapa percobaan yang diizinkan dari `n` kali. */
const izin = (n: number, coba: (i: number) => { ok: boolean }) =>
  Array.from({ length: n }, (_, i) => coba(i).ok).filter(Boolean).length;

beforeEach(() => dengan({}));
afterEach(() => vi.unstubAllEnvs());

describe("getClientIp", () => {
  it("env kosong: header alamat diabaikan semuanya", async () => {
    dengan({ "x-forwarded-for": "1.2.3.4", "x-real-ip": "1.2.3.4", "cf-connecting-ip": "1.2.3.4" });
    vi.stubEnv("TRUSTED_IP_HEADER", "");
    expect(await getClientIp()).toBe("unknown");
    vi.stubEnv("TRUSTED_IP_HEADER", undefined);
    expect(await getClientIp()).toBe("unknown");
  });

  it("hanya membaca header yang dipercaya", async () => {
    vi.stubEnv("TRUSTED_IP_HEADER", " CF-Connecting-IP ");
    dengan({ "x-forwarded-for": "6.6.6.6", "x-real-ip": "6.6.6.6", "cf-connecting-ip": "203.0.113.7" });
    expect(await getClientIp()).toBe("203.0.113.7");
    dengan({ "cf-connecting-ip": "2001:db8::1" });
    expect(await getClientIp()).toBe("2001:db8::1");
    dengan({ "x-forwarded-for": "6.6.6.6", "x-real-ip": "6.6.6.6" });
    expect(await getClientIp()).toBe("unknown");
  });

  it("isi yang bukan satu alamat IP, atau nama header yang salah, dianggap tidak diketahui", async () => {
    vi.stubEnv("TRUSTED_IP_HEADER", "cf-connecting-ip");
    for (const isi of ["6.6.6.6, 203.0.113.7", "bukan-ip", ""]) {
      dengan({ "cf-connecting-ip": isi });
      expect(await getClientIp()).toBe("unknown");
    }
    vi.stubEnv("TRUSTED_IP_HEADER", "cf connecting ip");
    expect(await getClientIp()).toBe("unknown");
  });
});

describe("batas percobaan login", () => {
  it("header dipalsukan tidak memberi jatah baru", async () => {
    vi.stubEnv("TRUSTED_IP_HEADER", "cf-connecting-ip");
    const email = emailBaru();
    let lolos = 0;
    for (let i = 0; i < 15; i++) {
      dengan({ "x-forwarded-for": `10.0.0.${i}`, "x-real-ip": `10.0.1.${i}`, "cf-connecting-ip": "203.0.113.7" });
      if (batasLogin(await getClientIp(), email).ok) lolos++;
    }
    expect(lolos).toBe(LOGIN_PER_ALAMAT);
  });

  it("per email: 20 percobaan dari alamat mana pun, email lain tidak ikut terkunci", () => {
    const email = emailBaru();
    expect(izin(40, (i) => batasLogin(`10.1.0.${i}`, email))).toBe(LOGIN_PER_EMAIL);
    expect(batasLogin("10.1.0.1", email)).toMatchObject({ ok: false });
    expect(batasLogin("10.1.0.200", emailBaru()).ok).toBe(true);
  });

  it("satu alamat yang sudah ditolak tidak menghabiskan jatah email", () => {
    const email = emailBaru();
    izin(100, () => batasLogin("10.2.0.1", email));
    expect(batasLogin("10.2.0.2", email).ok).toBe(true);
  });

  it("login berhasil menghapus kedua hitungan", () => {
    const email = emailBaru();
    izin(19, (i) => batasLogin(`10.3.0.${i % 4}`, email));
    izin(5, () => batasLogin("10.3.0.9", email));
    expect(batasLogin("10.3.0.9", email).ok).toBe(false);
    resetBatasLogin("10.3.0.9", email);
    expect(izin(30, (i) => batasLogin(i < 6 ? "10.3.0.9" : `10.3.1.${i}`, email))).toBe(LOGIN_PER_EMAIL);
  });

  it("alamat tidak diketahui: jatah bersama lebih longgar, login tetap 5 per email", () => {
    expect(izin(1000, () => rateLimitAlamat("uji", "unknown", 5, 60_000))).toBe(5 * JATAH_BERSAMA);
    expect(izin(1000, () => rateLimitAlamat("uji", "203.0.113.7", 5, 60_000))).toBe(5);
    const email = emailBaru();
    expect(izin(30, () => batasLogin("unknown", email))).toBe(LOGIN_PER_ALAMAT);
  });
});
