import { beforeEach, describe, expect, it, vi } from "vitest";

const createMany = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({ prisma: { searchLog: { createMany } } }));
const { logSearch } = await import("@/lib/search/log");

const catat = (i: number) =>
  logSearch({ queryText: `kopi ${"a".repeat(i % 3)}`, resultCount: i, method: "hybrid", locale: "id" });

beforeEach(() => {
  createMany.mockReset().mockImplementation(() => new Promise((r) => setTimeout(r, 1)));
});

describe("log pencarian", () => {
  it("saat ramai: tulisan tidak pernah bersamaan dan tidak ada yang hilang", async () => {
    let serentak = 0;
    createMany.mockImplementation(async () => {
      expect(++serentak).toBe(1);
      await new Promise((r) => setTimeout(r, 1));
      serentak--;
    });
    await Promise.all(Array.from({ length: 500 }, (_, i) => catat(i)));
    const jumlah = createMany.mock.calls.flatMap(([a]) => a.data.map((d: { resultCount: number }) => d.resultCount));
    expect(jumlah).toEqual(Array.from({ length: 500 }, (_, i) => i));
    expect(createMany.mock.calls.length).toBeLessThan(10);
  });

  it("database gagal: tidak melempar, dan catatan berikutnya tetap ditulis", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    createMany.mockRejectedValueOnce(new Error("db"));
    await expect(catat(1)).resolves.toBeUndefined();
    await catat(2);
    expect(createMany).toHaveBeenCalledTimes(2);
  });
});
