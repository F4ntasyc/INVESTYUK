// Precision@5 tahap 1: mengambil hasil 30 kueri untuk dinilai manusia. Tidak menghitung nilai.
// Pakai: npx tsx tests/ai-eval/ambil-pencarian.ts
// Memanggil fungsi dan parameter yang sama dengan halaman /peluang, tanpa menulis log pencarian.
import "dotenv/config";
import { writeFileSync } from "node:fs";
import { EMBEDDING_MODEL, embedText } from "@/lib/ai/embedding";
import { MIN_SEMANTIC_SCORE, SEMANTIC_SCORE_MARGIN } from "@/lib/ai/semantic-search";
import { queryOpportunities } from "@/lib/data/opportunities";
import { urutanAwal } from "@/lib/peluang/kueri";
import { prisma } from "@/lib/prisma";
import { keywordTokens } from "@/lib/search/relevance";
import { acak, tulisCsv } from "./bantu";
import DAFTAR from "./kueri.json";

const FOLDER = "docs/uji-mutu";
const TERATAS = 5;
const BENIH = 20261230;

type Asal = "kata" | "filter" | "pelonggaran" | "makna-dekat";

async function jalankan(kueri: string, bahasa: "id" | "en", semantic: "on" | "off") {
  process.env.SEMANTIC_SEARCH = semantic;
  let kehabisanWaktu = false;
  const warn = console.warn;
  console.warn = (...isi: unknown[]) => {
    kehabisanWaktu = true;
    warn(...isi);
  };
  try {
    const r = await queryOpportunities(bahasa, {
      q: kueri,
      sort: urutanAwal(kueri),
      page: 1,
      pageSize: 12,
      includeMarkers: true,
      semantic: true,
    });
    const asalUtama: Asal = r.search?.relaxed
      ? "pelonggaran"
      : keywordTokens(r.search?.residual ?? "").length > 0
        ? "kata"
        : "filter";
    // Urutan tampil di /peluang: hasil utama, lalu "Mungkin juga cocok".
    const tampil = [
      ...r.items.map((o) => ({ o, asal: asalUtama })),
      ...r.nearby.map((o) => ({ o, asal: "makna-dekat" as Asal })),
    ].slice(0, TERATAS);
    return { r, tampil, kehabisanWaktu };
  } finally {
    console.warn = warn;
  }
}

async function main() {
  process.env.SEMANTIC_SEARCH = "on";
  await embedText("pemanasan", "query");

  const baris: (string | number)[][] = [];
  const kunci = [];
  for (const { no, kueri, bahasa } of DAFTAR as { no: number; kueri: string; bahasa: "id" | "en" }[]) {
    const kondisi = {
      kata_saja: await jalankan(kueri, bahasa, "off"),
      hybrid: await jalankan(kueri, bahasa, "on"),
    };
    if (kondisi.hybrid.kehabisanWaktu) throw new Error(`Kueri ${no}: semantic gagal, ulangi.`);

    const gabungan = new Map(
      Object.values(kondisi).flatMap(({ tampil }) => tampil.map(({ o }) => [o.id, o] as const)),
    );
    const rinci = await prisma.opportunity.findMany({
      where: { id: { in: [...gabungan.keys()] } },
      select: { id: true, summaryId: true, summaryEn: true },
      orderBy: { slug: "asc" },
    });
    for (const s of acak(rinci, BENIH + no)) {
      const o = gabungan.get(s.id)!;
      baris.push([
        no, kueri, o.title, o.sectorName, o.districtName, o.valueShort,
        bahasa === "en" ? s.summaryEn : s.summaryId, "", "", "",
      ]);
    }
    kunci.push({
      no,
      kueri,
      bahasa,
      kondisi: Object.fromEntries(
        Object.entries(kondisi).map(([nama, { r, tampil }]) => [
          nama,
          {
            metode: r.method,
            totalHasilUtama: r.total,
            jumlahMaknaDekat: r.nearby.length,
            pelonggaran: r.search?.relaxed ?? false,
            hasil: tampil.map(({ o, asal }, i) => ({
              peringkat: i + 1, id: o.id, slug: o.slug, peluang: o.title, asal,
            })),
          },
        ]),
      ),
    });
  }

  tulisCsv(
    `${FOLDER}/penilaian.csv`,
    ["no", "kueri", "peluang", "sektor", "kecamatan", "nilai", "ringkasan", "penilai_1", "penilai_2", "keputusan"],
    baris,
  );
  writeFileSync(
    `${FOLDER}/kunci.json`,
    `${JSON.stringify({ dibuat: new Date().toISOString(), teratas: TERATAS, benihAcak: BENIH, model: EMBEDDING_MODEL, ambang: { MIN_SEMANTIC_SCORE, SEMANTIC_SCORE_MARGIN }, kueri: kunci }, null, 2)}\n`,
    "utf8",
  );
  console.log(`${kunci.length} kueri, ${baris.length} baris untuk dinilai.`);
}

main()
  .catch((e: unknown) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
