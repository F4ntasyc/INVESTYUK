// Meniru Cloudflare Tunnel: Host dari domain luar, X-Forwarded-Proto https, dan CF-Connecting-IP.
// Server dinyalakan dengan TRUSTED_IP_HEADER=cf-connecting-ip dan AUTH_URL=https://<DOMAIN>.
//   UJI_DB=investyuk_uji_beban node tests/ai-eval/uji-proxy.mjs
import http from "node:http";
import { env, idAksi, lapor } from "./server-action.mjs";

const PORT = Number(process.env.PORT_UJI ?? 3100);
const HOST = process.env.DOMAIN ?? "uji-sus.trycloudflare.com";

// Memakai node:http karena fetch tidak mengizinkan header Host diubah.
async function minta(path, { method = "GET", headers = {}, form } = {}) {
  let isi;
  const jenis = {};
  if (form) {
    const r = new Response(form);
    isi = Buffer.from(await r.arrayBuffer());
    jenis["content-type"] = r.headers.get("content-type");
    jenis["content-length"] = isi.length;
  }
  return new Promise((ok, gagal) => {
    const q = http.request(
      {
        host: "localhost", port: PORT, path, method,
        headers: {
          host: HOST, "x-forwarded-host": HOST, "x-forwarded-proto": "https",
          "x-forwarded-for": "198.51.100.77", "cf-connecting-ip": "198.51.100.77", ...jenis, ...headers,
        },
      },
      (r) => {
        let teks = "";
        r.setEncoding("utf8");
        r.on("data", (d) => (teks += d));
        r.on("end", () => ok({ status: r.statusCode, header: r.headers, teks }));
      },
    );
    q.on("error", gagal);
    q.end(isi);
  });
}
async function aksi(nama, path, data, awal, origin = `https://${HOST}`) {
  const form = new FormData();
  for (const [k, v] of Object.entries(data)) form.append(`_1_${k}`, v);
  form.append("0", JSON.stringify([awal, "$K1"]));
  const r = await minta(path, { method: "POST", form, headers: { "next-action": idAksi(nama), origin, accept: "text/x-component" } });
  return { ...r, nilai: r.teks.match(/^1:(.*)$/m)?.[1] ?? "", kuki: (r.header["set-cookie"] ?? []).join("; ") };
}
const tanpaSkrip = (t) => t.replace(/<script[\s\S]*?<\/script>/g, "");
const luarDomain = (u) => /^https?:\/\//.test(u) && !u.startsWith(`https://${HOST}`);

for (const [nama, path, bahasa] of [["Beranda", "/", "id"], ["Pencarian", "/peluang?q=kopi", "id"], ["Pindah ke Inggris", "/en/peluang?q=coffee", "en"]]) {
  const r = await minta(path);
  const lokal = /https?:\/\/(localhost|127\.)/.test(tanpaSkrip(r.teks));
  lapor(nama, `200, lang=${bahasa}, tanpa tautan localhost`, `${r.status}, localhost: ${lokal}`, r.status === 200 && !lokal && r.teks.includes(`lang="${bahasa}"`));
}
for (const [path, tujuan] of [["/id/peluang", "/peluang"], ["/dashboard", "/masuk"]]) {
  const r = await minta(path);
  const u = r.header.location ?? "";
  lapor(`${path} dialihkan`, `${tujuan} di domain yang sama`, `${r.status} ${u}`, r.status === 307 && u.includes(tujuan) && !luarDomain(u));
}
const email = `uji-proxy-${Date.now()}@example.com`;
const slug = (await minta("/peluang")).teks.match(/href="\/peluang\/([a-z0-9-]+)"/)[1];
const kirim = await aksi("submitInquiryAction", "/inquiry", {
  locale: "id", name: "Uji Proxy", email, phone: "", organization: "", message: "Pesan uji di balik proxy, boleh dihapus.",
  opportunitySlug: slug, consent: "on", website: "", renderedAt: String(Date.now() - 20_000),
}, { status: "idle" });
const kode = kirim.nilai.match(/INV-[A-Z0-9-]+/)?.[0] ?? "";
lapor("Kirim inquiry", "dapat kode", kode ? "dapat kode" : kirim.status, Boolean(kode));
const lacak = await aksi("trackInquiryAction", "/lacak", { locale: "id", trackingCode: kode, email }, { status: "idle" });
lapor("Lacak inquiry", "ok", lacak.nilai.slice(0, 15), lacak.nilai.includes('"status":"ok"'));

const akun = { locale: "id", email: "admin@investyuk.test", password: process.env.SANDI_UJI ?? env.SEED_TEST_PASSWORD };
const masuk = await aksi("loginAction", "/masuk", akun, {});
const sesi = masuk.kuki.match(/investyuk_session=[^;]+/)?.[0] ?? "";
lapor("Login", "kuki sesi Secure", `sesi ${Boolean(sesi)}, Secure ${/secure/i.test(masuk.kuki)}`, Boolean(sesi) && /secure/i.test(masuk.kuki));
const dasbor = await minta("/dashboard", { headers: { cookie: sesi } });
lapor("Dashboard sesudah login", "200", dasbor.status, dasbor.status === 200);
const asing = await aksi("loginAction", "/masuk", akun, {}, "https://situs-lain.example");
lapor("Formulir dari situs lain", "ditolak", asing.status, asing.status >= 400 && !asing.kuki.includes("investyuk_session="));
