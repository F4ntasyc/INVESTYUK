import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { HANYA_SERVER } from "@/i18n/pesan-klien";

const berkas = readdirSync("src", { recursive: true, encoding: "utf8" })
  .map((f) => join("src", f).replaceAll("\\", "/"))
  .filter((f) => /\.tsx?$/.test(f) && !f.includes("/generated/") && !/\/dashboard\//.test(f));

describe("pesan untuk komponen browser", () => {
  it("kelompok yang tidak dikirim memang tidak dipakai useTranslations di luar dashboard", () => {
    const dipakai = berkas.flatMap((f) =>
      [...readFileSync(f, "utf8").matchAll(/useTranslations\(\s*(?:["'`]([\w.]*)|([^"'`]))/g)].map((m) => ({
        f,
        kelompok: m[1]?.split(".")[0] ?? "(tidak terbaca)",
      })),
    );
    expect(dipakai.length).toBeGreaterThan(20);
    const terlarang = new Set<string>([...HANYA_SERVER, "", "(tidak terbaca)"]);
    expect(dipakai.filter((d) => terlarang.has(d.kelompok))).toEqual([]);
  });
});
