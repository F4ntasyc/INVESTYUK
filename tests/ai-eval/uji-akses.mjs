// Uji akses, pelacakan, batas login, dan header keamanan pada hasil build (bab 6 PMP).
// Permintaan dikirim langsung ke server action, tanpa lewat formulir.
// Skrip ini MENULIS data, jadi hanya mau jalan bila server memakai database klon:
//   UJI_DB=investyuk_uji_restore BASE_URL=http://localhost:3100 node tests/ai-eval/uji-akses.mjs
// Bila server memakai TRUSTED_IP_HEADER, beri nama header yang sama lewat HEADER_IP. Batas
// dihitung di memori server, jadi nyalakan ulang server sebelum mengulang skrip ini.
import { aksi, BASE, env, lapor, sesi, sql } from "./server-action.mjs";

const HEADER_IP = process.env.HEADER_IP ?? "";
/** Alamat asli menurut proxy; tanpa HEADER_IP server tidak mengenal alamat siapa pun. */
const dari = (ip) => (HEADER_IP ? { [HEADER_IP]: ip } : {});
console.log(`Mode: ${HEADER_IP ? `server mempercayai ${HEADER_IP}` : "TRUSTED_IP_HEADER kosong"}`);

const pertanian = sesi("dinas.pertanian@investyuk.test");
const investor = sesi("investor1@investyuk.test");
const admin = sesi("admin@investyuk.test");

// 1. Halaman dashboard
const RUTE = [
  "", "/peluang", "/peluang/baru", "/peluang/1", "/inquiry", "/inquiry/5", "/konten", "/pengguna",
  "/sektor", "/audit", "/hapus-data", "/ai",
];
async function buka(path, cookie) {
  const r = await fetch(BASE + path, { headers: cookie ? { cookie } : {}, redirect: "manual" });
  const t = await r.text();
  const alih = r.headers.get("location") ?? t.match(/http-equiv="refresh" content="[^"]*url=([^"]+)"/)?.[1] ?? "";
  return { status: r.status, alih: alih.replace(BASE, ""), h1: t.match(/<h1[^>]*>(.*?)<\/h1>/s)?.[1]?.replace(/<[^>]+>/g, "") ?? "" };
}
for (const [siapa, cookie] of [["Tamu", ""], ["Investor", investor], ["Dinas Pertanian", pertanian], ["Admin", admin]]) {
  for (const r of RUTE) {
    const h = await buka(`/dashboard${r}`, cookie);
    console.log(`${siapa} | /dashboard${r} | ${h.status} | ${h.alih} | ${h.h1}`);
  }
}

// 2. Peluang sektor lain
const barisPeluang = (id) => sql(`select * from opportunities where id=${id}`)[0];
const sidik = (id) => JSON.stringify(barisPeluang(id) ?? null);
function formulir(id, ubah = {}) {
  const o = barisPeluang(id);
  const f = { locale: "id" };
  for (const k of [
    "id", "slug", "titleId", "titleEn", "summaryId", "summaryEn", "descriptionId", "descriptionEn", "sectorId",
    "districtId", "address", "latitude", "longitude", "investmentValue", "estRoiPercent", "paybackYears",
    "landAreaHa", "jobsEstimate", "status",
  ]) f[k] = o[k] === "NULL" ? "" : o[k];
  if (o.featured === "1") f.featured = "on";
  return { ...f, ...ubah };
}
const IDLE = { status: "idle" };
async function ubahPeluang(nama, id, cookie, ubah, harusBerubah) {
  const lama = sidik(id);
  const r = await aksi("saveOpportunityAction", `/dashboard/peluang/${id}`, { cookie, awal: IDLE, form: formulir(id, ubah) });
  const berubah = sidik(id) !== lama;
  lapor(nama, harusBerubah ? "tersimpan" : "ditolak, data tetap", `${r.http} ${r.hasil}; data ${berubah ? "BERUBAH" : "tetap"}`, berubah === harusBerubah);
}
await ubahPeluang("Kontrol: Dinas Pertanian mengubah peluang sendiri (5)", 5, pertanian, { titleId: "Uji akses 5" }, true);
await ubahPeluang("Dinas Pertanian mengubah peluang Perikanan (1)", 1, pertanian, { titleId: "Uji akses 1" }, false);
await ubahPeluang("Sama, sectorId dipalsukan ke Pertanian", 1, pertanian, { titleId: "Uji akses 1", sectorId: "1" }, false);
await ubahPeluang("Dinas Pertanian memindah peluang sendiri ke Perikanan", 6, pertanian, { sectorId: "2" }, false);
await ubahPeluang("Investor mengubah peluang", 1, investor, { titleId: "Uji akses 1" }, false);
await ubahPeluang("Tamu mengubah peluang", 1, "", { titleId: "Uji akses 1" }, false);
for (const [siapa, cookie] of [["Dinas Pertanian", pertanian], ["Investor", investor], ["Tamu", ""]]) {
  const lama = sidik(2);
  const r = await aksi("deleteOrArchiveOpportunityAction", "/dashboard/peluang/2", { cookie, args: [2, "id"] });
  lapor(`${siapa} menghapus/mengarsipkan peluang Perikanan (2)`, "ditolak, data tetap", `${r.http}; data ${sidik(2) === lama ? "tetap" : "BERUBAH"}`, sidik(2) === lama);
}
await aksi("deleteOrArchiveOpportunityAction", "/dashboard/peluang/17", { cookie: pertanian, args: [17, "id"] });
const sisa = barisPeluang(17)?.status ?? "TERHAPUS";
lapor("Kontrol: Dinas Pertanian menghapus/mengarsipkan peluang sendiri (17)", "ARCHIVED atau TERHAPUS", sisa, sisa !== "PUBLISHED");
for (const [siapa, cookie, boleh] of [["Dinas Pertanian", pertanian, false], ["Investor", investor, false], ["Admin (kontrol)", admin, true]]) {
  const r = await aksi("revealInquiryContactAction", "/dashboard/inquiry/5", { cookie, args: [5] });
  const terbuka = /"ok":true/.test(r.hasil);
  lapor(`${siapa} membuka kontak inquiry Perikanan (5)`, boleh ? "terbuka" : "ditolak", `${r.http} ok:${terbuka}`, terbuka === boleh);
}

// 3. Pelacakan inquiry
const inq = sql("select trackingCode, email from inquiries where id=5")[0];
const lacak = (code, email, ip) =>
  aksi("trackInquiryAction", "/lacak", { header: dari(ip), awal: IDLE, form: { locale: "id", trackingCode: code, email } });
const status = (r) => r.hasil.match(/"status":"(\w+)"/)?.[1] ?? r.hasil;
for (const [nama, code, email, harap] of [
  ["Kode benar, email salah", inq.trackingCode, "orang.lain@example.com", "not_found"],
  ["Kode salah, email benar", "INV-AAAA-BBBB-CC", inq.email, "not_found"],
  ["Kontrol: kode dan email benar", inq.trackingCode, inq.email, "ok"],
]) {
  const s = status(await lacak(code, email, "198.51.100.1"));
  lapor(`Lacak: ${nama}`, harap, s, s === harap);
}
// Tanpa alamat tepercaya semua orang berbagi satu jatah, jadi jatahnya 20 kali lebih besar.
const JATAH_LACAK = HEADER_IP ? 15 : 15 * 20;
const pakai = HEADER_IP ? 0 : 3;
const deret = [];
for (let i = 0; i < JATAH_LACAK - pakai + 2; i++) deret.push(status(await lacak(inq.trackingCode, "x@example.com", "198.51.100.2")));
lapor(`Batas pelacakan ${JATAH_LACAK} kali per 15 menit`, `ke-${JATAH_LACAK + 1} rateLimited`, `ke-${deret.indexOf("rateLimited") + pakai + 1}`, deret.indexOf("rateLimited") + pakai === JATAH_LACAK);

// 4. Batas percobaan login
const masuk = async (email, password, header = {}) => {
  const r = await aksi("loginAction", "/masuk", { header, awal: {}, form: { locale: "id", email, password } });
  return r.sesiBaru ? "MASUK" : (r.hasil.match(/"error":"(\w+)"/)?.[1] ?? `${r.http} ${r.hasil}`);
};
const target = "dinas.pariwisata@investyuk.test";
const benar = env.SEED_TEST_PASSWORD;
const semua = (d, x) => d.every((y) => y === x);
const asal = dari("198.51.100.9");
const a = [];
for (let i = 0; i < 7; i++) a.push(await masuk(target, `salah-${i}`, asal));
lapor("Login salah 7 kali, alamat sama", "ke-6 dst. rateLimited", a.join(","), a.indexOf("rateLimited") === 5);
const b = await masuk(target, benar, asal);
lapor("Sandi benar saat terkunci", "rateLimited", b, b === "rateLimited");
for (const nama of ["x-forwarded-for", "x-real-ip", "forwarded", "true-client-ip", ...(HEADER_IP ? [] : ["cf-connecting-ip"])]) {
  const c = [];
  for (let i = 0; i < 10; i++) {
    const ip = `203.0.113.${i + 1}`;
    c.push(await masuk(target, `salah-${i}`, { ...asal, [nama]: nama === "forwarded" ? `for=${ip}` : ip }));
  }
  lapor(`Login salah 10 kali lagi, ${nama} dipalsukan`, "tetap rateLimited", [...new Set(c)].join(","), semua(c, "rateLimited"));
}
if (HEADER_IP) {
  const e = [];
  for (let i = 0; i < 18; i++) e.push(await masuk(target, `salah-${i}`, dari(`203.0.113.${i + 1}`)));
  lapor("Batas per email: 5 salah tadi + alamat asli yang terus berganti", "15 lagi lalu rateLimited", `rateLimited mulai ke-${e.indexOf("rateLimited") + 1}`, e.indexOf("rateLimited") === 15);
  const f = await masuk(target, benar, dari("203.0.113.200"));
  lapor("Sandi benar dari alamat baru saat batas email habis", "rateLimited", f, f === "rateLimited");
}
const g = [];
for (let putaran = 0; putaran < 6; putaran++) {
  for (let i = 0; i < 4; i++) g.push(await masuk("investor2@investyuk.test", `salah-${i}`, asal));
  g.push(await masuk("investor2@investyuk.test", benar, asal));
}
lapor("Login benar menghapus hitungan (6 putaran: 4 salah lalu benar)", "6 kali MASUK, tidak pernah rateLimited", `${g.filter((x) => x === "MASUK").length} MASUK, ${g.filter((x) => x === "rateLimited").length} rateLimited`, g.filter((x) => x === "MASUK").length === 6 && !g.includes("rateLimited"));

// 5. Header keamanan
for (const p of ["/", "/peluang?q=kopi", "/masuk", "/en/peluang", "/dashboard", "/api/cari?q=kopi"]) {
  const r = await fetch(BASE + p, { redirect: "manual" });
  await r.arrayBuffer();
  console.log(`HEADER | ${p} | ${r.status}`);
  for (const k of [
    "content-security-policy", "strict-transport-security", "x-content-type-options", "x-frame-options",
    "referrer-policy", "permissions-policy", "x-powered-by",
  ]) console.log(`   ${k}: ${r.headers.get(k) ?? "(tidak ada)"}`);
}
