// Cetak cookie sesi untuk pengujian dengan curl/Invoke-WebRequest (hanya dev).
// Pakai:  node scripts/dev-session.mjs admin@investyuk.test
// Lalu:   curl.exe -H "Cookie: investyuk_session=<token>" http://localhost:3000/dashboard
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { SignJWT } from "jose";

const email = process.argv[2];
if (!email) throw new Error("Usage: node scripts/dev-session.mjs <email>");

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")];
    }),
);

const row = execFileSync(
  "docker",
  [
    "exec", "investyuk-db", "mysql", "-N", "-B", "-uroot",
    `-p${env.MYSQL_ROOT_PASSWORD}`, env.MYSQL_DATABASE, "-e",
    `select id, ifnull(name,''), role, ifnull(agencyId,'') from users where email='${email.replace(/'/g, "")}'`,
  ],
  { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
).trim();
if (!row) throw new Error("Pengguna tidak ditemukan");
const [id, name, role, agencyId] = row.split("\t");

const token = await new SignJWT({
  role,
  agencyId: agencyId ? Number(agencyId) : null,
  name,
  email,
})
  .setProtectedHeader({ alg: "HS256" })
  .setSubject(id)
  .setIssuedAt()
  .setExpirationTime("1d")
  .sign(new TextEncoder().encode(env.AUTH_SECRET));

console.log(token);
