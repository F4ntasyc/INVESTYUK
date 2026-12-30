import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mariadbConfigFromUrl, ukuranKolam } from "@/lib/db-config";
import { ambilSimpanan, buangSimpanan } from "@/lib/simpanan";

const extractor = vi.hoisted(() => vi.fn());
vi.mock("@huggingface/transformers", () => ({ env: {}, pipeline: async () => extractor }));
const { embedKueri } = await import("@/lib/ai/embedding");

/** Janji yang diselesaikan dari luar. */
function tunda<T>() {
  let selesai!: (v: T) => void;
  const janji = new Promise<T>((r) => (selesai = r));
  return { janji, selesai };
}

beforeEach(() => {
  buangSimpanan();
  extractor.mockReset().mockImplementation(async () => ({ data: new Float32Array(384).fill(0.05) }));
});
afterEach(() => vi.useRealTimers());

describe("simpanan data publik", () => {
  it("permintaan bersamaan dan berikutnya berbagi satu pembacaan", async () => {
    const muat = vi.fn(async () => ["a"]);
    const [x, y] = await Promise.all([ambilSimpanan("k", 1000, muat), ambilSimpanan("k", 1000, muat)]);
    expect(await ambilSimpanan("k", 1000, muat)).toBe(x);
    expect(y).toBe(x);
    expect(muat).toHaveBeenCalledOnce();
  });

  it("dibaca ulang sesudah waktunya habis atau dibuang", async () => {
    vi.useFakeTimers();
    const muat = vi.fn(async () => 1);
    await ambilSimpanan("k", 1000, muat);
    vi.advanceTimersByTime(1001);
    await ambilSimpanan("k", 1000, muat);
    expect(muat).toHaveBeenCalledTimes(2);
    buangSimpanan();
    await ambilSimpanan("k", 1000, muat);
    expect(muat).toHaveBeenCalledTimes(3);
  });

  it("pembacaan yang dimulai sebelum perubahan tidak menimpa data baru", async () => {
    const lama = tunda<string>();
    const pertama = ambilSimpanan("k", 1000, () => lama.janji);
    buangSimpanan();
    expect(await ambilSimpanan("k", 1000, async () => "baru")).toBe("baru");
    lama.selesai("lama");
    expect(await pertama).toBe("lama");
    expect(await ambilSimpanan("k", 1000, async () => "tidak dibaca")).toBe("baru");
  });

  it("kegagalan tidak disimpan", async () => {
    await expect(ambilSimpanan("k", 1000, async () => Promise.reject(new Error("db")))).rejects.toThrow("db");
    expect(await ambilSimpanan("k", 1000, async () => 7)).toBe(7);
  });
});

describe("simpanan embedding kueri", () => {
  it("kueri yang sama dihitung sekali, juga saat bersamaan", async () => {
    await Promise.all([embedKueri("kopi susu"), embedKueri("kopi susu")]);
    await embedKueri("kopi susu");
    await embedKueri("teh");
    expect(extractor).toHaveBeenCalledTimes(2);
  });

  it("yang gagal dicoba lagi, dan jumlahnya dibatasi", async () => {
    extractor.mockRejectedValueOnce(new Error("model"));
    await expect(embedKueri("gagal")).rejects.toThrow("model");
    await embedKueri("gagal");
    expect(extractor).toHaveBeenCalledTimes(2);
    for (let i = 0; i < 300; i++) await embedKueri(`isi ${i}`);
    extractor.mockClear();
    await embedKueri("isi 299");
    expect(extractor).not.toHaveBeenCalled();
    await embedKueri("gagal"); // sudah terdorong keluar
    expect(extractor).toHaveBeenCalledOnce();
  });
});

describe("kolam koneksi database", () => {
  it("DATABASE_POOL_SIZE dipakai bila wajar, selain itu bawaan", () => {
    expect(ukuranKolam("25")).toBe(25);
    for (const isi of [undefined, "", "0", "-3", "2.5", "banyak", "5000"]) expect(ukuranKolam(isi)).toBe(10);
  });
  it("prepared statement disimpan (tanpa ini tiap kueri tertahan)", () => {
    expect(mariadbConfigFromUrl("mysql://u:p@localhost:3307/x").prepareCacheLength).toBeGreaterThan(0);
  });
});
