import { SignJWT } from "jose";
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  kuki: new Map<string, { value: string; opsi?: Record<string, unknown> }>(),
  pengguna: vi.fn(),
  redirect: vi.fn((tujuan: unknown) => {
    throw Object.assign(new Error("redirect"), { tujuan });
  }),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => m.kuki.get(n),
    set: (n: string, value: string, opsi: Record<string, unknown>) => m.kuki.set(n, { value, opsi }),
    delete: (n: string) => m.kuki.delete(n),
  }),
}));
vi.mock("@/i18n/navigation", () => ({ redirect: m.redirect }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique: m.pengguna } } }));

const RAHASIA = "rahasia-khusus-unit-test-0123456789";
const { createSession, destroySession, getCurrentUser, getSession, requireRole, SESSION_COOKIE } =
  await import("@/lib/auth/session");

const dinas = { id: "u1", name: "Dinas", email: "dinas@contoh.test", role: "DINAS" as const, agencyId: 2 };
const token = () => m.kuki.get(SESSION_COOKIE)!.value;
const pasang = (value: string) => m.kuki.set(SESSION_COOKIE, { value });
const buat = (opsi: { rahasia?: string; kedaluwarsa?: string | number; sub?: string } = {}) => {
  const jwt = new SignJWT({ role: "ADMIN", agencyId: null, name: "X", email: "x@contoh.test" })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(opsi.kedaluwarsa ?? "1h");
  if (opsi.sub !== "") jwt.setSubject(opsi.sub ?? "u9");
  return jwt.sign(new TextEncoder().encode(opsi.rahasia ?? RAHASIA));
};
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");

beforeEach(() => {
  vi.stubEnv("AUTH_SECRET", RAHASIA);
  m.kuki.clear();
  m.pengguna.mockReset().mockResolvedValue({ ...dinas, isActive: true });
  m.redirect.mockClear();
});

describe("sesi login", () => {
  it("sesi valid terbaca kembali, kukinya httpOnly", async () => {
    await createSession(dinas);
    expect(m.kuki.get(SESSION_COOKIE)?.opsi).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/" });
    expect(await getSession()).toEqual(dinas);
    await destroySession();
    expect(await getSession()).toBeNull();
  });

  it("kuki hanya lewat HTTPS di produksi", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await createSession(dinas);
    expect(m.kuki.get(SESSION_COOKIE)?.opsi).toMatchObject({ secure: true });
  });

  it("sesi kedaluwarsa ditolak", async () => {
    pasang(await buat({ kedaluwarsa: Math.floor(Date.now() / 1000) - 60 }));
    expect(await getSession()).toBeNull();
  });

  it("isi yang diubah ditolak", async () => {
    await createSession(dinas);
    const [kepala, isi, tanda] = token().split(".");
    const asli = JSON.parse(Buffer.from(isi, "base64url").toString());
    pasang([kepala, b64({ ...asli, role: "ADMIN" }), tanda].join("."));
    expect(await getSession()).toBeNull();
    // Tanda tangan dihapus dan algoritmanya diganti "none".
    pasang([b64({ alg: "none" }), b64({ ...asli, role: "ADMIN" }), ""].join("."));
    expect(await getSession()).toBeNull();
  });

  it("kunci lain, tanpa subjek, atau bukan token: ditolak", async () => {
    for (const isi of [await buat({ rahasia: "kunci-lain-yang-cukup-panjang" }), await buat({ sub: "" }), "acak"]) {
      pasang(isi);
      expect(await getSession()).toBeNull();
    }
  });

  it("AUTH_SECRET terlalu pendek: sesi tidak bisa dibuat", async () => {
    vi.stubEnv("AUTH_SECRET", "pendek");
    await expect(createSession(dinas)).rejects.toThrow("AUTH_SECRET");
  });
});

describe("pengguna terkini dan peran", () => {
  it("peran diambil dari database, bukan dari token", async () => {
    await createSession({ ...dinas, role: "ADMIN" });
    expect((await getCurrentUser())?.role).toBe("DINAS");
  });

  it("akun nonaktif atau terhapus dianggap tidak login", async () => {
    await createSession(dinas);
    m.pengguna.mockResolvedValueOnce({ ...dinas, isActive: false });
    expect(await getCurrentUser()).toBeNull();
    m.pengguna.mockResolvedValueOnce(null);
    expect(await getCurrentUser()).toBeNull();
  });

  it("requireRole: tamu ke halaman masuk, peran salah ke beranda, peran cocok lolos", async () => {
    await expect(requireRole(["ADMIN"], { next: "/dashboard" })).rejects.toMatchObject({
      tujuan: { href: { pathname: "/masuk", query: { next: "/dashboard" } }, locale: "id" },
    });
    expect(m.pengguna).not.toHaveBeenCalled();
    await createSession(dinas);
    await expect(requireRole(["ADMIN"], { locale: "en" })).rejects.toMatchObject({
      tujuan: { href: "/", locale: "en" },
    });
    expect(await requireRole(["DINAS", "ADMIN"])).toEqual(dinas);
  });
});
