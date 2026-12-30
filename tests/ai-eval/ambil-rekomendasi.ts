// Top-3 rekomendasi untuk 5 profil investor, untuk dinilai manusia. Skor sengaja tidak ditulis.
// Pakai: npx tsx tests/ai-eval/ambil-rekomendasi.ts
import "dotenv/config";
import { recommendOpportunities } from "@/lib/data/opportunities";
import { formatNumber } from "@/lib/format";
import type { BudgetPreset, RecommendPriority } from "@/lib/recommend/score";
import { prisma } from "@/lib/prisma";
import { tulisCsv } from "./bantu";

const MODAL = { kecil: "di bawah Rp1 miliar", menengah: "Rp1–25 miliar", besar: "di atas Rp25 miliar" };
const PRIORITAS = { payback: "balik modal cepat", roi: "ROI tinggi", jobs: "banyak lapangan kerja" };

const PROFIL: {
  nama: string;
  sektor: string[];
  kecamatan: string[];
  modal: BudgetPreset;
  prioritas: RecommendPriority;
}[] = [
  { nama: "1. Pemula pesisir", sektor: ["perikanan"], kecamatan: ["muara-sentosa", "teluk-lazuardi"], modal: "kecil", prioritas: "payback" },
  { nama: "2. Pengusaha wisata", sektor: ["pariwisata"], kecamatan: ["pantai-karang-biru"], modal: "menengah", prioritas: "roi" },
  { nama: "3. Perusahaan besar", sektor: ["industri", "energi"], kecamatan: ["padang-seroja", "gunung-damar"], modal: "besar", prioritas: "jobs" },
  { nama: "4. Pelaku kreatif kota", sektor: ["ekonomi-kreatif", "perdagangan"], kecamatan: ["kota-harapan"], modal: "kecil", prioritas: "roi" },
  // Sulit dipenuhi: tidak ada peluang energi di Pantai Karang Biru.
  { nama: "5. Energi di pesisir, modal kecil", sektor: ["energi"], kecamatan: ["pantai-karang-biru"], modal: "kecil", prioritas: "jobs" },
];

async function main() {
  const [sektor, kecamatan] = await Promise.all([prisma.sector.findMany(), prisma.district.findMany()]);
  const nama = new Map([
    ...sektor.map((s) => [s.slug, s.nameId] as const),
    ...kecamatan.map((k) => [k.slug, k.name] as const),
  ]);
  const sebut = (slug: string[]) =>
    slug.map((s) => {
      const n = nama.get(s);
      if (!n) throw new Error(`Slug tidak dikenal: ${s}`);
      return n;
    }).join(" / ");

  const baris: (string | number)[][] = [];
  for (const p of PROFIL) {
    const penuh = await prisma.opportunity.count({
      where: {
        status: "PUBLISHED",
        sector: { slug: { in: p.sektor } },
        district: { slug: { in: p.kecamatan } },
      },
    });
    console.log(`${p.nama}: ${penuh} peluang cocok sektor dan lokasi sekaligus`);
    // Sama dengan panggilan di /rekomendasi (6 hasil), lalu diambil tiga teratas.
    const hasil = await recommendOpportunities("id", {
      sectors: p.sektor,
      districts: p.kecamatan,
      budget: p.modal,
      priority: p.prioritas,
      limit: 6,
    });
    const pilihan = `Sektor: ${sebut(p.sektor)}; Lokasi: ${sebut(p.kecamatan)}; Modal: ${MODAL[p.modal]}; Prioritas: ${PRIORITAS[p.prioritas]}`;
    const teratas = hasil.slice(0, 3);
    const pekerja = new Map(
      (
        await prisma.opportunity.findMany({
          where: { id: { in: teratas.map((r) => r.card.id) } },
          select: { id: true, jobsEstimate: true },
        })
      ).map((o) => [o.id, o.jobsEstimate]),
    );
    teratas.forEach(({ card: o }, i) => {
      const n = pekerja.get(o.id);
      baris.push([
        p.nama, pilihan, i + 1, o.title, o.sectorName, o.districtName, o.valueShort,
        `${formatNumber(o.estRoiPercent, "id")}%`,
        `${formatNumber(o.paybackYears, "id")} tahun`,
        n == null ? "tidak ada data" : `${formatNumber(n, "id")} orang`,
        "", "", "",
      ]);
    });
  }
  tulisCsv(
    "docs/uji-mutu/penilaian-rekomendasi.csv",
    ["profil", "pilihan", "peringkat", "peluang", "sektor", "kecamatan", "nilai", "ROI", "balik modal", "pekerja", "penilai_1", "penilai_2", "keputusan"],
    baris,
  );
  console.log(`${baris.length} baris.`);
}

main()
  .catch((e: unknown) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
