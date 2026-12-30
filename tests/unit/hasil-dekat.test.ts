import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** Peluang tiruan; vektornya dua angka pertama dari 384, sisanya nol. */
type Baris = ReturnType<typeof baris>;

const mocks = vi.hoisted(() => ({
  embed: vi.fn<(teks: string) => Promise<number[]>>(),
  data: { isi: [] as unknown[] },
}));

const isi = (x: number, y: number) => [x, y, ...Array<number>(382).fill(0)];
const vektor = (skor: number) => isi(skor, Math.sqrt(1 - skor * skor));

const cocokkan = (o: Record<string, unknown>, w: Record<string, unknown>): boolean =>
  Object.entries(w).every(([k, v]) => {
    if (k === "AND") return (v as Record<string, unknown>[]).every((x) => cocokkan(o, x));
    if (k === "OR") return (v as Record<string, unknown>[]).some((x) => cocokkan(o, x));
    if (k === "NOT") return !cocokkan(o, v as Record<string, unknown>);
    if (v === null || typeof v !== "object") return o[k] === v;
    const s = v as Record<string, unknown>;
    if ("contains" in s)
      return String(o[k]).toLowerCase().includes(String(s.contains).toLowerCase());
    if ("in" in s) return (s.in as unknown[]).includes(o[k]);
    const batas = ["gte", "lte", "gt", "lt"].filter((b) => b in s);
    if (batas.length === 0) return cocokkan(o[k] as Record<string, unknown>, s);
    const n = o[k] as bigint;
    return batas.every((b) => {
      const m = s[b] as bigint;
      return b === "gte" ? n >= m : b === "lte" ? n <= m : b === "gt" ? n > m : n < m;
    });
  });

vi.mock("@/lib/prisma", () => {
  const cari = ({ where = {} }: { where?: Record<string, unknown> } = {}) =>
    (mocks.data.isi as Record<string, unknown>[]).filter((o) => cocokkan(o, where));
  return {
    prisma: {
      opportunity: {
        findMany: vi.fn(async (a: { where?: Record<string, unknown> }) => cari(a)),
        count: vi.fn(async (a: { where?: Record<string, unknown> }) => cari(a).length),
      },
    },
  };
});
vi.mock("@/lib/search/dictionary", () => ({
  getSearchDictionary: async () => ({ sectors: [], districts: [], vocabulary: [] }),
}));
vi.mock("@/lib/ai/embedding", async (asli) => ({
  ...(await asli<typeof import("@/lib/ai/embedding")>()),
  embedKueri: mocks.embed,
}));

const { buangSimpanan } = await import("@/lib/simpanan");
const { queryOpportunities } = await import("@/lib/data/opportunities");
const { opportunityEmbeddingHash } = await import("@/lib/ai/opportunity-embeddings");
const { EMBEDDING_MODEL } = await import("@/lib/ai/embedding");
const { MAKS_HASIL_DEKAT, TUNGGU_MS } = await import("@/lib/ai/hasil-dekat");
const { jumlahPerPilihan } = await import("@/lib/peluang/saring");

function baris(id: number, judul: string, juta: number, skor: number | null) {
  const teks = {
    titleId: judul,
    titleEn: judul,
    summaryId: "Ringkasan",
    summaryEn: "Summary",
    descriptionId: "Deskripsi",
    descriptionEn: "Description",
  };
  return {
    id,
    slug: `p-${id}`,
    ...teks,
    status: "PUBLISHED",
    sector: { slug: "perikanan", nameId: "Perikanan", nameEn: "Fisheries", color: "blue", icon: null },
    district: { slug: "sari-mekar", name: "Sari Mekar" },
    cluster: null,
    images: [],
    coverImageUrl: null,
    investmentValue: BigInt(juta) * BigInt(1_000_000),
    estRoiPercent: 20,
    paybackYears: 4,
    embedding: skor === null ? null : vektor(skor),
    embeddingModel: skor === null ? null : EMBEDDING_MODEL,
    embeddingHash: skor === null ? null : opportunityEmbeddingHash(teks),
  };
}

const isiData = (...b: Baris[]) => {
  mocks.data.isi = b;
  buangSimpanan();
};
const cari = (q: string, lain: Parameters<typeof queryOpportunities>[1] = {}) =>
  queryOpportunities("id", { q, semantic: true, includeMarkers: true, ...lain });
const idDari = (daftar: { id: number }[]) => daftar.map((o) => o.id);

beforeEach(() => {
  mocks.embed.mockReset().mockResolvedValue(isi(1, 0));
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("hasil dekat di queryOpportunities", () => {
  it("3 hasil kata atau lebih: model tidak dipanggil", async () => {
    isiData(baris(1, "Kopi A", 1, 0.9), baris(2, "Kopi B", 1, 0.9), baris(3, "Kopi C", 1, 0.9), baris(4, "Teh", 1, 0.95));
    const r = await cari("kopi");
    expect(r).toMatchObject({ total: 3, nearby: [], method: "fallback" });
    expect(mocks.embed).not.toHaveBeenCalled();
  });

  it("1-2 hasil kata: hasil dekat menambah, termirip dulu, tanpa mengulang", async () => {
    isiData(baris(1, "Kopi A", 1, 0.99), baris(2, "Teh", 1, 0.86), baris(3, "Cokelat", 1, 0.87), baris(4, "Baja", 1, 0.5));
    const r = await cari("kopi");
    expect(idDari(r.items)).toEqual([1]);
    expect(idDari(r.nearby)).toEqual([3, 2]);
    expect(r).toMatchObject({ total: 1, totalPages: 1, method: "hybrid", search: { relaxed: false } });
    expect(idDari(r.markers)).toEqual([1]);
    expect(r.nearby.every((o) => o.relevance === undefined)).toBe(true);
    expect(mocks.embed).toHaveBeenCalledExactlyOnceWith("kopi");
  });

  it("0 hasil kata dengan hasil dekat: tidak dilonggarkan", async () => {
    isiData(baris(1, "Teh", 1, 0.86), baris(2, "Baja", 1, 0.5));
    const r = await cari("kopi");
    expect(r).toMatchObject({ items: [], total: 0, markers: [], method: "hybrid", search: { relaxed: false } });
    expect(idDari(r.nearby)).toEqual([1]);
  });

  it("0 hasil kata tanpa yang cukup mirip: dilonggarkan seperti biasa", async () => {
    isiData(baris(1, "Teh", 1, 0.82), baris(2, "Baja", 1, 0.5));
    const r = await cari("ayam");
    expect(r).toMatchObject({ total: 2, nearby: [], method: "hybrid", search: { relaxed: true } });
  });

  it("paling banyak enam, dan peluang tanpa embedding dilewati", async () => {
    isiData(baris(1, "Tanpa vektor", 1, null), ...[2, 3, 4, 5, 6, 7, 8, 9].map((i) => baris(i, `P${i}`, 1, 0.9)));
    const r = await cari("kopi");
    expect(idDari(r.nearby)).toEqual([2, 3, 4, 5, 6, 7]);
    expect(r.nearby).toHaveLength(MAKS_HASIL_DEKAT);
  });

  it("filter harga tetap syarat mutlak", async () => {
    isiData(baris(1, "Teh", 400, 0.86), baris(2, "Cokelat", 900, 0.99));
    const dariKalimat = await cari("kopi di bawah 500 juta");
    expect(idDari(dariKalimat.nearby)).toEqual([1]);
    expect(mocks.embed).toHaveBeenCalledWith("kopi");
    expect(idDari((await cari("kopi", { maxJuta: 500 })).nearby)).toEqual([1]);
    expect(idDari((await cari("kopi", { budget: "besar" })).nearby)).toEqual([]);
  });

  it("model gagal: sama persis seperti tanpa semantic", async () => {
    isiData(baris(1, "Teh", 1, 0.9));
    mocks.embed.mockRejectedValue(new Error("tidak ada internet"));
    expect(await cari("kopi")).toEqual(await cari("kopi", { semantic: false }));
  });

  it("model terlalu lama: berhenti menunggu, hasil biasa", async () => {
    isiData(baris(1, "Teh", 1, 0.9));
    const biasa = await cari("kopi", { semantic: false });
    vi.useFakeTimers();
    mocks.embed.mockReturnValue(new Promise(() => {}));
    const r = cari("kopi");
    await vi.advanceTimersByTimeAsync(TUNGGU_MS);
    expect(await r).toEqual(biasa);
  });

  it.each([
    ["persis", { exact: true }],
    ["halaman kedua", { page: 2 }],
    ["tanpa parameter semantic (/api/cari)", { semantic: undefined }],
  ])("%s: model tidak dipanggil", async (_, lain) => {
    isiData(baris(1, "Teh", 1, 0.9));
    expect((await cari("kopi", lain)).nearby).toEqual([]);
    expect(mocks.embed).not.toHaveBeenCalled();
  });

  it("tidak ada kata tersisa atau env mati: model tidak dipanggil", async () => {
    isiData(baris(1, "Teh", 1, 0.9));
    await cari("di bawah 500 juta");
    vi.stubEnv("SEMANTIC_SEARCH", "off");
    expect(await cari("kopi")).toMatchObject({ nearby: [], method: "fallback" });
    expect(mocks.embed).not.toHaveBeenCalled();
  });
});

describe("jumlah filter saat ada hasil dekat", () => {
  const semua = [
    { sektor: "perikanan", kecamatan: "a", kelompok: null, nilai: BigInt(1e9), roi: 1, balikModal: 1, pekerja: 1, kata: "teh" },
  ];
  const f = { sektor: [], kecamatan: [], kata: ["kopi"] };
  it("hanya menghitung hasil kata, dan tanpa hasil dekat tetap dilonggarkan", () => {
    expect(jumlahPerPilihan(semua, f, true).sektor).toEqual({});
    expect(jumlahPerPilihan(semua, f).sektor).toEqual({ perikanan: 1 });
  });
});
