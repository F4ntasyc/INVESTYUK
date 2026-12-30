// Memanggil server action hasil build langsung, tanpa lewat formulir. Dipakai skrip uji di folder ini.
// Hanya untuk database salinan: UJI_DB wajib mengandung "_uji_".
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

export const BASE = process.env.BASE_URL ?? "http://localhost:3100";
export const DB = process.env.UJI_DB ?? "";
if (!/_uji_/.test(DB)) throw new Error("UJI_DB harus nama database salinan (mengandung _uji_).");

export const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^"|"$/g, "")]),
);

export function sql(q) {
  const out = execFileSync(
    "docker",
    ["exec", "-e", "MYSQL_PWD", "investyuk-db", "mysql", "--default-character-set=utf8mb4", "-uroot", DB, "-e", q],
    {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      env: { ...process.env, MYSQL_PWD: env.MYSQL_ROOT_PASSWORD },
    },
  );
  const [kepala, ...baris] = out.replace(/\r/g, "").trimEnd().split("\n").map((l) => l.split("\t"));
  return baris.map((b) => Object.fromEntries(kepala.map((k, i) => [k, b[i]])));
}

export const sesi = (email) =>
  `investyuk_session=${execFileSync("node", ["scripts/dev-session.mjs", email], { encoding: "utf8" }).trim()}`;

const manifest = JSON.parse(readFileSync(".next/server/server-reference-manifest.json", "utf8")).node;
export const idAksi = (nama) => Object.entries(manifest).find(([, v]) => v.exportedName === nama)[0];

/** Argumen berupa nilai JSON (`args`), atau `form` sebagai FormData setelah state awal `awal`. */
export async function aksi(nama, path, { cookie, ip, header = {}, awal, form, args } = {}) {
  let body;
  const headers = { "next-action": idAksi(nama), origin: BASE, accept: "text/x-component", ...header };
  if (cookie) headers.cookie = cookie;
  if (ip) headers["x-forwarded-for"] = ip;
  if (form) {
    body = new FormData();
    for (const [k, v] of Object.entries(form)) body.append(`_1_${k}`, v);
    body.append("0", JSON.stringify(awal === undefined ? ["$K1"] : [awal, "$K1"]));
  } else {
    body = JSON.stringify(args);
    headers["content-type"] = "text/plain;charset=UTF-8";
  }
  const r = await fetch(BASE + path, { method: "POST", headers, body, redirect: "manual" });
  const teks = await r.text();
  const hasil = teks.match(/^1:(.*)$/m)?.[1]?.slice(0, 200) ?? "(tanpa nilai balik)";
  return {
    http: r.status,
    hasil,
    lokasi: r.headers.get("x-action-redirect") ?? r.headers.get("location") ?? "",
    kuki: r.headers.get("set-cookie") ?? "",
    sesiBaru: (r.headers.get("set-cookie") ?? "").includes("investyuk_session="),
  };
}

export const lapor = (nama, harap, dapat, lulus) =>
  console.log(`${lulus ? "LULUS" : "GAGAL"} | ${nama} | harap: ${harap} | hasil: ${dapat}`);
