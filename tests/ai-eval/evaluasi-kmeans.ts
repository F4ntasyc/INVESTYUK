// Silhouette K = 2 sampai 6 dan isi kelompok untuk K = 3 dan 4, dari data sekarang.
// Pakai: npx tsx tests/ai-eval/evaluasi-kmeans.ts   (Markdown ke layar; database hanya dibaca)
import "dotenv/config";
import { compareK, evaluateK } from "@/lib/clustering/evaluation";
import { prepareFeatures } from "@/lib/clustering/features";
import { formatNumber, formatRupiahPendek } from "@/lib/format";
import { prisma } from "@/lib/prisma";

const TARGET = 0.4;
const des = (n: number) => n.toLocaleString("id-ID", { minimumFractionDigits: 4, maximumFractionDigits: 4 });
const angka = (n: number) => formatNumber(n, "id");

async function main() {
  // Pembacaan yang sama dengan `dataset` di src/lib/actions/clustering.ts.
  const rows = (
    await prisma.opportunity.findMany({ where: { status: "PUBLISHED" }, orderBy: { id: "asc" } })
  ).map((o) => ({
    id: o.id,
    judul: o.titleId,
    investmentValue: o.investmentValue,
    estRoiPercent: Number(o.estRoiPercent),
    paybackYears: Number(o.paybackYears),
    jobsEstimate: o.jobsEstimate,
    landAreaHa: o.landAreaHa === null ? null : Number(o.landAreaHa),
  }));
  const { points } = prepareFeatures(rows);
  const cetak = (s = "") => console.log(s);

  cetak(`Data: ${rows.length} peluang terbit.`);
  cetak();
  cetak("| K | Silhouette | Target | Status | Anggota per kelompok | Inertia |");
  cetak("|---|---|---|---|---|---|");
  for (const r of compareK(points)) {
    const s = r.silhouette ?? 0;
    cetak(`| ${r.k} | ${des(s)} | ≥ 0,4 | ${s >= TARGET ? "Lulus" : "Tidak lulus"} | ${r.counts.join(", ")} | ${des(r.inertia)} |`);
  }

  for (const k of [3, 4]) {
    const { labels, counts } = evaluateK(points, k);
    cetak();
    cetak(`#### K = ${k}`);
    cetak();
    cetak("| Kelompok | Anggota | Nilai investasi | ROI (%) | Balik modal (tahun) | Pekerja | Luas lahan (ha) |");
    cetak("|---|---|---|---|---|---|---|");
    const isi = counts.map((_, g) => rows.filter((_, i) => labels[i] === g));
    const rentang = (v: (number | null)[]) => {
      const ada = v.filter((x): x is number => x !== null);
      const kosong = v.length - ada.length;
      const teks = ada.length ? `${angka(Math.min(...ada))}–${angka(Math.max(...ada))}` : "tidak ada data";
      return kosong && ada.length ? `${teks} (${kosong} tanpa data)` : teks;
    };
    isi.forEach((g, i) => {
      const nilai = g.map((o) => o.investmentValue).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
      cetak(`| ${i + 1} | ${g.length} | ${formatRupiahPendek(nilai[0], "id")}–${formatRupiahPendek(nilai[nilai.length - 1], "id")} | ${rentang(g.map((o) => o.estRoiPercent))} | ${rentang(g.map((o) => o.paybackYears))} | ${rentang(g.map((o) => o.jobsEstimate))} | ${rentang(g.map((o) => o.landAreaHa))} |`);
    });
    cetak();
    isi.forEach((g, i) => cetak(`- **Kelompok ${i + 1}:** ${g.map((o) => o.judul).join("; ")}.`));
  }
}

main()
  .catch((e: unknown) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
