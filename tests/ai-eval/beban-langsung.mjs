// Pembanding k6: beban yang sama, tetapi dikirim langsung dari Windows, tanpa jaringan Docker.
//   node tests/ai-eval/beban-langsung.mjs <pengguna> <jeda min> <jeda maks> <detik>
import { readFileSync } from "node:fs";
import http from "node:http";

const [VU, JEDA_MIN, JEDA_MAKS, DETIK] = process.argv.slice(2).map(Number);
const PORT = Number(process.env.PORT_UJI ?? 3100);
const isi = JSON.parse(readFileSync("tests/ai-eval/kueri.json", "utf8"));
const kueri = Array.isArray(isi) ? isi : isi.kueri;
const agent = new http.Agent({ keepAlive: true });
const mulai = Date.now();
const catatan = [];
const galat = {};

const buka = (path) =>
  new Promise((ok, gagal) => {
    const r = http.get({ host: "localhost", port: PORT, path, agent, timeout: 30_000 }, (s) => {
      let t = "";
      s.setEncoding("utf8");
      s.on("data", (d) => (t += d));
      s.on("end", () => (s.statusCode === 200 && t.includes("<h1") ? ok() : gagal(new Error(`status ${s.statusCode}`))));
      s.on("error", gagal);
    });
    r.on("timeout", () => r.destroy(new Error("lewat 30 detik")));
    r.on("error", gagal);
  });

async function pengguna() {
  while (Date.now() - mulai < DETIK * 1000) {
    const k = kueri[Math.floor(Math.random() * kueri.length)];
    const awalan = k.locale === "en" || k.bahasa === "en" ? "/en" : "";
    const detik = (Date.now() - mulai) / 1000;
    const t = performance.now();
    try {
      await buka(`${awalan}/peluang?q=${encodeURIComponent(k.kueri || k.q)}`);
    } catch (e) {
      const jenis = e.code ?? e.message;
      galat[jenis] = (galat[jenis] ?? 0) + 1;
    }
    catatan.push([detik, performance.now() - t]);
    await new Promise((r) => setTimeout(r, (JEDA_MIN + Math.random() * (JEDA_MAKS - JEDA_MIN)) * 1000));
  }
}
await Promise.all(Array.from({ length: VU }, pengguna));

const ringkas = (nama, baris) => {
  const x = baris.map((b) => b[1]).sort((a, b) => a - b);
  const p = (q) => Math.round(x[Math.min(x.length - 1, Math.floor(x.length * q))]);
  console.log(`${nama}: ${x.length} permintaan, p50 ${p(0.5)}, p95 ${p(0.95)}, p99 ${p(0.99)}, maks ${p(1)} ms`);
};
ringkas("Semua", catatan);
ringkas("5 detik pertama (semua mulai serentak)", catatan.filter((c) => c[0] < 5));
ringkas("Sesudahnya", catatan.filter((c) => c[0] >= 5));
console.log("Galat:", JSON.stringify(galat));
process.exit();
