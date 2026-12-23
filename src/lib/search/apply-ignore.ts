// Penerapan pengabaian chip terdeteksi (PRD 5.2 FR-AI-05).
// Fungsi MURNI. Pengguna menghapus chip lewat parameter URL "abaikan";
// kuncinya: "sektor:<slug>", "kecamatan:<slug>", "min", "maks".
import type { DetectedToken, ParsedQuery } from "./parse-query";

export type KeyedDetectedToken = DetectedToken & { key: string };

/** Sama dengan ParsedQuery (tetap dapat dipakai sebagai ParsedQuery), tiap token diberi `key`. */
export type IgnoredParsedQuery = Omit<ParsedQuery, "detected"> & { detected: KeyedDetectedToken[] };

/** Kunci "abaikan" untuk satu token terdeteksi. */
export function detectedKey(token: DetectedToken): string {
  switch (token.type) {
    case "sector":
      return `sektor:${token.value}`;
    case "district":
      return `kecamatan:${token.value}`;
    case "min":
      return "min";
    default:
      return "maks";
  }
}

/** Awalan "kecamatan"/"kec" ikut terdeteksi; jangan dikembalikan sebagai kata kunci. */
const DISTRICT_PREFIX_RE = /^(?:kecamatan|kec)\s+/;

export function applyIgnore(parsed: ParsedQuery, ignore: string[]): IgnoredParsedQuery {
  const ignored = new Set((Array.isArray(ignore) ? ignore : []).filter((k) => typeof k === "string"));
  const restored: string[] = [];
  const detected: KeyedDetectedToken[] = [];

  for (const token of parsed.detected) {
    const key = detectedKey(token);
    if (!ignored.has(key)) {
      detected.push({ ...token, key });
      continue;
    }
    // Teks sektor/kecamatan dikembalikan ke residual agar tetap dicari sebagai
    // kata kunci; teks min/maks dibuang.
    if (token.type === "sector") restored.push(token.text);
    else if (token.type === "district") restored.push(token.text.replace(DISTRICT_PREFIX_RE, ""));
  }

  const result: IgnoredParsedQuery = {
    sectors: parsed.sectors.filter((s) => !ignored.has(`sektor:${s}`)),
    districts: parsed.districts.filter((d) => !ignored.has(`kecamatan:${d}`)),
    residual: [parsed.residual, ...restored].join(" ").replace(/\s+/g, " ").trim(),
    detected,
  };
  if (parsed.minJuta !== undefined && !ignored.has("min")) result.minJuta = parsed.minJuta;
  if (parsed.maxJuta !== undefined && !ignored.has("maks")) result.maxJuta = parsed.maxJuta;
  return result;
}
