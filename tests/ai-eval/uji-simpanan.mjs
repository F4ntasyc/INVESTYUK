// Data publik disimpan 60 detik di memori server. Skrip ini mengubah data lewat server action
// dashboard, lalu memeriksa bahwa halaman publik LANGSUNG berubah, bukan sesudah 60 detik.
//   UJI_DB=investyuk_uji_beban BASE_URL=http://localhost:3100 node tests/ai-eval/uji-simpanan.mjs
import { aksi, BASE, lapor, sesi, sql } from "./server-action.mjs";

const cookie = sesi("admin@investyuk.test");
const halaman = async (p) => (await (await fetch(BASE + p)).text()).replace(/<script[\s\S]*?<\/script>/g, "");
/** Halaman dibuka dulu supaya datanya pasti tersimpan di memori sebelum diubah. */
async function uji(nama, path, ubah, teks, harusAda) {
  const sebelum = (await halaman(path)).includes(teks);
  await ubah();
  const sesudah = (await halaman(path)).includes(teks);
  lapor(nama, `${!harusAda} lalu ${harusAda}`, `${sebelum} lalu ${sesudah}`, sebelum === !harusAda && sesudah === harusAda);
}
const cap = `Uji${Date.now().toString(36)}`;
const baris = (id) => sql(`select * from opportunities where id=${id}`)[0];
async function simpanPeluang(id, ubah) {
  const o = baris(id);
  const form = { locale: "id" };
  for (const k of [
    "id", "slug", "titleId", "titleEn", "summaryId", "summaryEn", "descriptionId", "descriptionEn", "sectorId",
    "districtId", "address", "latitude", "longitude", "investmentValue", "estRoiPercent", "paybackYears",
    "landAreaHa", "jobsEstimate", "status",
  ]) form[k] = o[k] === "NULL" ? "" : o[k];
  if (o.featured === "1") form.featured = "on";
  await aksi("saveOpportunityAction", `/dashboard/peluang/${id}`, { cookie, awal: { status: "idle" }, form: { ...form, ...ubah } });
}
const { id, slug } = sql("select id, slug from opportunities where status='PUBLISHED' order by id limit 1 offset 3")[0];
const tautan = `href="/peluang/${slug}"`;
const cari = `/peluang?q=${cap}`;
await uji("Judul baru langsung bisa dicari", cari, () => simpanPeluang(id, { titleId: `${cap} judul` }), `${cap} judul`, true);
await uji("Judul diubah lagi", cari, () => simpanPeluang(id, { titleId: `${cap} lagi` }), `${cap} lagi`, true);
await uji("Peluang ditarik dari terbit", cari, () => simpanPeluang(id, { status: "DRAFT" }), tautan, false);
await uji("Peluang diterbitkan lagi", cari, () => simpanPeluang(id, { status: "PUBLISHED" }), tautan, true);

const kelompok = () => sql("select c.id, c.labelId from clusters c join cluster_runs r on r.id=c.runId where r.isActive=1 order by c.id")[0];
await uji("Ganti nama kelompok", "/peluang", () =>
  aksi("renameCluster", "/dashboard/ai", { cookie, awal: Number(kelompok().id), form: { labelId: `${cap} kelompok`, labelEn: `${cap} group` } }), `${cap} kelompok`, true);
const lama = Number(kelompok().id);
const opsi = async () => [...new Set([...(await halaman("/peluang")).matchAll(/name="kelompok"[^>]*value="(\d+)"|kelompok=(\d+)/g)].map((m) => m[1] ?? m[2]))].map(Number);
const opsiLama = await opsi();
await aksi("runClustering", "/dashboard/ai", { cookie, args: [3] });
const baru = Number(kelompok().id);
const opsiBaru = await opsi();
lapor("Klasterisasi ulang mengganti kelompok di filter", `mulai dari id ${baru}, bukan ${lama}`, `${opsiLama} lalu ${opsiBaru}`, baru > lama && opsiLama.includes(lama) && opsiBaru.includes(baru) && !opsiBaru.includes(lama));

const s = sql("select * from sectors order by id limit 1")[0];
await uji("Nama sektor diubah", "/peluang", () =>
  aksi("saveSectorAction", "/dashboard/sektor", { cookie, form: { ...Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v === "NULL" ? "" : v])), locale: "id", nameId: `${cap} sektor` } }), `${cap} sektor`, true);
