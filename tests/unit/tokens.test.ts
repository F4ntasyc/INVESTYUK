import { beforeEach, describe, expect, it, vi } from "vitest";

type Baris = { identifier: string; token: string; expires: Date };
const db = vi.hoisted(() => ({ isi: [] as { identifier: string; token: string; expires: Date }[] }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: async (langkah: Promise<unknown>[]) => Promise.all(langkah),
    verificationToken: {
      deleteMany: async ({ where }: { where: Partial<Baris> }) => {
        const sisa = db.isi.filter((b) => !Object.entries(where).every(([k, v]) => b[k as keyof Baris] === v));
        const count = db.isi.length - sisa.length;
        db.isi = sisa;
        return { count };
      },
      create: async ({ data }: { data: Baris }) => void db.isi.push(data),
      findUnique: async ({ where }: { where: { token: string } }) =>
        db.isi.find((b) => b.token === where.token) ?? null,
    },
  },
}));

const { consumeToken, hashVerificationToken, issueToken } = await import("@/lib/auth/tokens");
const EMAIL = "orang@contoh.test";

beforeEach(() => {
  db.isi = [];
});

describe("token verifikasi dan reset", () => {
  it("yang disimpan hanya hash, bukan token aslinya", async () => {
    const t = await issueToken("reset", ` ${EMAIL.toUpperCase()} `, 60_000);
    expect(t).toMatch(/^[a-f0-9]{64}$/);
    expect(db.isi).toMatchObject([{ identifier: `reset:${EMAIL}`, token: hashVerificationToken(t) }]);
    expect(JSON.stringify(db.isi)).not.toContain(t);
  });

  it("hanya bisa dipakai sekali, juga saat dipakai bersamaan", async () => {
    const t = await issueToken("reset", EMAIL, 60_000);
    const hasil = await Promise.all([consumeToken("reset", t), consumeToken("reset", t)]);
    expect(hasil.filter(Boolean)).toEqual([EMAIL]);
    expect(await consumeToken("reset", t)).toBeNull();
  });

  it("token kedaluwarsa ditolak dan ikut dihapus", async () => {
    const t = await issueToken("reset", EMAIL, -1000);
    expect(await consumeToken("reset", t)).toBeNull();
    expect(db.isi).toEqual([]);
  });

  it("token untuk tujuan lain ditolak tanpa menghanguskannya", async () => {
    const t = await issueToken("verify", EMAIL, 60_000);
    expect(await consumeToken("reset", t)).toBeNull();
    expect(await consumeToken("verify", t)).toBe(EMAIL);
  });

  it("token baru membatalkan token lama untuk tujuan yang sama", async () => {
    const lama = await issueToken("reset", EMAIL, 60_000);
    const baru = await issueToken("reset", EMAIL, 60_000);
    expect(await consumeToken("reset", lama)).toBeNull();
    expect(await consumeToken("reset", baru)).toBe(EMAIL);
  });

  it("isi yang bukan token tidak dicari ke database", async () => {
    for (const isi of ["", "abc", "z".repeat(64), "a".repeat(65)]) expect(await consumeToken("reset", isi)).toBeNull();
  });
});
