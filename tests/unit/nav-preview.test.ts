import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const db = vi.hoisted(() => ({
  sector: { findMany: vi.fn() },
  district: { findMany: vi.fn() },
  procedureStep: { findMany: vi.fn() },
  article: { findMany: vi.fn() },
  faq: { findMany: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({ prisma: db }));

const kec = (name: string, n: number) => ({ name, _count: { opportunities: n } });

async function muat() {
  vi.resetModules(); // cache modul kosong di setiap test
  return (await import("@/lib/data/nav")).getNavPreview;
}

beforeEach(() => {
  vi.useFakeTimers();
  db.sector.findMany.mockResolvedValue([
    { nameId: "Perikanan", nameEn: "Fisheries", _count: { opportunities: 4 } },
  ]);
  db.district.findMany.mockResolvedValue([
    kec("A", 1), kec("B", 9), kec("C", 0), kec("D", 3), kec("E", 5), kec("F", 2), kec("G", 7),
  ]);
  db.procedureStep.findMany.mockResolvedValue([{ titleId: "Telusuri", titleEn: "Explore" }]);
  db.article.findMany.mockResolvedValue([
    { titleId: "Artikel", titleEn: "Article", contentId: "kata", contentEn: "word" },
  ]);
  db.faq.findMany.mockResolvedValue([{ questionId: "Apa?", questionEn: "What?" }]);
});

afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
});

describe("getNavPreview", () => {
  it("mengambil 5 kecamatan terbanyak dan jumlah seluruh kecamatan", async () => {
    const p = await (await muat())("id");
    expect(p?.jumlahKecamatan).toBe(7);
    expect(p?.lokasi.map((d) => d.nama)).toEqual(["B", "G", "E", "D", "F"]);
  });

  it("menggabungkan permintaan bersamaan dan menyimpan 5 menit per bahasa", async () => {
    const get = await muat();
    await Promise.all([get("id"), get("id")]);
    await get("id");
    expect(db.sector.findMany).toHaveBeenCalledTimes(1);

    expect((await get("en"))?.sektor[0].nama).toBe("Fisheries");
    expect(db.sector.findMany).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(5 * 60 * 1000 + 1);
    await get("id");
    expect(db.sector.findMany).toHaveBeenCalledTimes(3);
  });

  it("mengembalikan null saat query gagal, tanpa menyimpan kegagalan", async () => {
    const get = await muat();
    db.faq.findMany.mockRejectedValueOnce(new Error("mati"));
    expect(await get("id")).toBeNull();
    expect(await get("id")).not.toBeNull();
  });

  it("tidak menahan halaman saat database menggantung", async () => {
    const get = await muat();
    db.sector.findMany.mockReturnValueOnce(new Promise(() => {}));
    const hasil = get("id");
    await vi.advanceTimersByTimeAsync(2500);
    expect(await hasil).toBeNull();
  });
});
