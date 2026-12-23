// Parser kueri bahasa alami → filter peluang (PRD 5.2 FR-AI-01).
// Fungsi MURNI: tanpa akses database. Kamus sektor/kecamatan disuplai pemanggil
// (lihat ./dictionary.ts) agar mudah diuji.
//
// Contoh: "lahan perikanan di bawah 500 juta"
//   → sectors ["perikanan"], maxJuta 500, residual "lahan".

export type SearchDictionary = {
  /** Nama id/en + sinonim, sudah digabung oleh pemanggil. */
  sectors: { slug: string; names: string[] }[];
  districts: { slug: string; names: string[] }[];
};

export type DetectedToken = {
  type: "sector" | "district" | "min" | "max";
  value: string | number;
  /** Potongan kueri (sesudah dinormalisasi: huruf kecil, spasi rapat). */
  text: string;
};

export type ParsedQuery = {
  sectors: string[];
  districts: string[];
  minJuta?: number;
  maxJuta?: number;
  residual: string;
  detected: DetectedToken[];
};

// ---------------------------------------------------------------------------
// Kosakata
// ---------------------------------------------------------------------------

const MAX_INDICATORS = [
  "di bawah",
  "dibawah",
  "kurang dari",
  "maksimal",
  "maks",
  "maksimum",
  "sampai",
  "hingga",
  "paling banyak",
  "under",
  "below",
  "max",
  "maximum",
  "up to",
  "less than",
  "at most",
];

const MIN_INDICATORS = [
  "di atas",
  "diatas",
  "lebih dari",
  "minimal",
  "min",
  "minimum",
  "paling sedikit",
  "above",
  "over",
  "at least",
  "more than",
];

/** Kata pembuka rentang: "antara 200 juta dan 500 juta". */
const RANGE_OPENERS = new Set(["antara", "between"]);
/** Penghubung rentang. "dan"/"and" hanya sah sesudah kata pembuka rentang. */
const RANGE_CONNECTORS = new Set(["-", "sampai", "hingga", "to", "sd"]);
const RANGE_CONNECTORS_AFTER_OPENER = new Set([...RANGE_CONNECTORS, "dan", "and"]);

/** Satuan → pengali ke JUTA rupiah. */
const UNITS: Record<string, number> = {
  ribu: 0.001,
  rb: 0.001,
  thousand: 0.001,
  juta: 1,
  jt: 1,
  million: 1,
  mio: 1,
  miliar: 1000,
  milyar: 1000,
  billion: 1000,
  bn: 1000,
  triliun: 1_000_000,
  trilyun: 1_000_000,
  trillion: 1_000_000,
};

const DISTRICT_PREFIXES = new Set(["kecamatan", "kec"]);

const STOPWORDS = new Set([
  "di",
  "yang",
  "untuk",
  "dan",
  "dengan",
  "ke",
  "dari",
  "in",
  "for",
  "the",
  "and",
  "with",
  "investasi",
  "peluang",
  "cari",
  "carikan",
  "mau",
  "ingin",
  "saya",
  "investment",
  "opportunity",
  "opportunities",
]);

// ---------------------------------------------------------------------------
// Normalisasi & tokenisasi
// ---------------------------------------------------------------------------

/** Huruf kecil, buang diakritik & tanda baca selain . , -, pisahkan angka dari huruf. */
function normalize(raw: string): string {
  return raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9.,\-\s]/g, " ")
    // "ekonomi-kreatif" → "ekonomi kreatif"; "200-500" → "200 - 500"
    .replace(/([a-z])-(?=[a-z])/g, "$1 ")
    .replace(/-/g, " - ")
    // "500jt" → "500 jt", "rp500" → "rp 500"
    .replace(/(\d)(?=[a-z])/g, "$1 ")
    .replace(/([a-z])(?=\d)/g, "$1 ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(raw: string): string[] {
  const out: string[] = [];
  for (const part of normalize(raw).split(" ")) {
    // Buang titik/koma di tepi ("kec." → "kec", "juta," → "juta"),
    // tetapi pertahankan yang berada di antara digit ("1,5", "1.500").
    const t = part.replace(/^[.,]+|[.,]+$/g, "");
    if (t) out.push(t);
  }
  return out;
}

const NUMBER_RE = /^\d+(?:[.,]\d+)*$/;

/**
 * "1.500" / "500.000.000" → titik 3-digit = pemisah ribuan.
 * "1,5" / "1.5" → desimal. "1.500,5" → ribuan + desimal.
 */
function parseNumber(token: string): number | null {
  if (!NUMBER_RE.test(token)) return null;
  let s = token;
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(s)) {
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (/^\d+[.,]\d+$/.test(s)) {
    s = s.replace(",", ".");
  } else if (!/^\d+$/.test(s)) {
    return null; // pola aneh seperti "1,2,3"
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

// ---------------------------------------------------------------------------
// Parser nilai investasi
// ---------------------------------------------------------------------------

type Amount = {
  start: number;
  /** Indeks sesudah token terakhir (eksklusif). */
  end: number;
  number: number;
  /** Pengali ke juta bila satuan diketahui; null bila tanpa satuan. */
  multiplier: number | null;
  hasRp: boolean;
};

function readAmount(tokens: string[], i: number, used: boolean[]): Amount | null {
  let j = i;
  let hasRp = false;
  if (tokens[j] === "rp" && !used[j]) {
    hasRp = true;
    j++;
  }
  if (j >= tokens.length || used[j]) return null;
  const number = parseNumber(tokens[j]);
  if (number === null) return null;
  j++;
  let multiplier: number | null = null;
  if (j < tokens.length && !used[j] && tokens[j] in UNITS) {
    multiplier = UNITS[tokens[j]];
    j++;
  }
  return { start: i, end: j, number, multiplier, hasRp };
}

/** Nilai dalam juta, atau null bila angka ini tidak bisa dianggap nilai uang. */
function toJuta(a: Amount, fallbackMultiplier: number | null = null): number | null {
  const mult = a.multiplier ?? fallbackMultiplier;
  let juta: number;
  if (mult !== null) {
    juta = a.number * mult;
  } else if (a.hasRp) {
    // "rp 500.000.000" → rupiah penuh
    juta = a.number / 1_000_000;
  } else {
    // Angka polos tanpa satuan/rp (mis. "500", nomor telepon) tidak dianggap nilai uang.
    return null;
  }
  return Math.round(juta * 1_000_000) / 1_000_000;
}

/** Cari frasa indikator yang berakhir tepat di indeks `end - 1`. */
function indicatorBefore(
  tokens: string[],
  end: number,
  used: boolean[],
): { kind: "min" | "max"; start: number } | null {
  let best: { kind: "min" | "max"; start: number } | null = null;
  let bestLen = 0;
  const check = (phrases: string[], kind: "min" | "max") => {
    for (const p of phrases) {
      const words = p.split(" ");
      const start = end - words.length;
      if (start < 0) continue;
      let ok = true;
      for (let k = 0; k < words.length; k++) {
        if (used[start + k] || tokens[start + k] !== words[k]) {
          ok = false;
          break;
        }
      }
      if (ok && words.length > bestLen) {
        best = { kind, start };
        bestLen = words.length;
      }
    }
  };
  check(MAX_INDICATORS, "max");
  check(MIN_INDICATORS, "min");
  return best;
}

// ---------------------------------------------------------------------------
// Pencocokan frasa kamus
// ---------------------------------------------------------------------------

type Phrase = { type: "sector" | "district"; slug: string; words: string[] };

function buildPhrases(dict: SearchDictionary): Phrase[] {
  const phrases: Phrase[] = [];
  const seen = new Set<string>();
  const add = (type: Phrase["type"], slug: string, name: string) => {
    const words = tokenize(name);
    if (words.length === 0) return;
    const key = `${type}|${slug}|${words.join(" ")}`;
    if (seen.has(key)) return;
    seen.add(key);
    phrases.push({ type, slug, words });
  };
  for (const d of dict?.districts ?? []) for (const n of d.names ?? []) add("district", d.slug, n);
  for (const s of dict?.sectors ?? []) for (const n of s.names ?? []) add("sector", s.slug, n);
  // Frasa terpanjang diprioritaskan; seri → kecamatan dulu (nama lengkap lebih spesifik).
  return phrases.sort(
    (a, b) => b.words.length - a.words.length || (a.type === b.type ? 0 : a.type === "district" ? -1 : 1),
  );
}

// ---------------------------------------------------------------------------
// Titik masuk
// ---------------------------------------------------------------------------

function emptyResult(): ParsedQuery {
  return { sectors: [], districts: [], residual: "", detected: [] };
}

export function parseSearchQuery(raw: string, dict: SearchDictionary): ParsedQuery {
  try {
    return parseInner(typeof raw === "string" ? raw : "", dict);
  } catch {
    return emptyResult();
  }
}

function parseInner(raw: string, dict: SearchDictionary): ParsedQuery {
  const tokens = tokenize(raw);
  if (tokens.length === 0) return emptyResult();

  const used: boolean[] = tokens.map(() => false);
  const detected: { at: number; token: DetectedToken }[] = [];
  const spanText = (a: number, b: number) => tokens.slice(a, b).join(" ");
  const mark = (a: number, b: number) => {
    for (let k = a; k < b; k++) used[k] = true;
  };

  let minJuta: number | undefined;
  let maxJuta: number | undefined;

  // 1) Nilai investasi (rentang dulu, lalu angka tunggal).
  for (let i = 0; i < tokens.length; i++) {
    if (used[i]) continue;

    // Rentang: "[antara] A (-|sampai|hingga|dan) B"
    const opener = RANGE_OPENERS.has(tokens[i]) ? 1 : 0;
    const a = readAmount(tokens, i + opener, used);
    if (a && a.end < tokens.length && !used[a.end]) {
      const connectors = opener ? RANGE_CONNECTORS_AFTER_OPENER : RANGE_CONNECTORS;
      if (connectors.has(tokens[a.end])) {
        const b = readAmount(tokens, a.end + 1, used);
        if (b) {
          const bJuta = toJuta(b);
          // "200 - 500 juta": A mewarisi satuan B.
          const aJuta = toJuta(a, b.multiplier);
          if (aJuta !== null && bJuta !== null) {
            const lo = Math.min(aJuta, bJuta);
            const hi = Math.max(aJuta, bJuta);
            const text = spanText(i, b.end);
            minJuta = lo;
            maxJuta = hi;
            detected.push({ at: i, token: { type: "min", value: lo, text } });
            detected.push({ at: i, token: { type: "max", value: hi, text } });
            mark(i, b.end);
            i = b.end - 1;
            continue;
          }
        }
      }
    }

    // Angka tunggal, dengan kata penunjuk yang menempel tepat sebelumnya.
    const single = readAmount(tokens, i, used);
    if (!single) continue;
    const juta = toJuta(single);
    if (juta === null) continue;
    const ind = indicatorBefore(tokens, single.start, used);
    const kind = ind?.kind ?? "max";
    const start = ind?.start ?? single.start;
    if (kind === "min") minJuta = juta;
    else maxJuta = juta;
    detected.push({ at: start, token: { type: kind, value: juta, text: spanText(start, single.end) } });
    mark(start, single.end);
    i = single.end - 1;
  }

  // 2) Kecamatan & sektor: pindai kiri→kanan, ambil frasa terpanjang di tiap posisi.
  const phrases = buildPhrases(dict);
  const sectors: string[] = [];
  const districts: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (used[i]) continue;
    const hit = phrases.find((p) => {
      if (i + p.words.length > tokens.length) return false;
      for (let k = 0; k < p.words.length; k++) {
        if (used[i + k] || tokens[i + k] !== p.words[k]) return false;
      }
      return true;
    });
    if (!hit) continue;
    let start = i;
    const end = i + hit.words.length;
    if (hit.type === "district") {
      if (start > 0 && !used[start - 1] && DISTRICT_PREFIXES.has(tokens[start - 1])) start--;
      if (!districts.includes(hit.slug)) districts.push(hit.slug);
    } else if (!sectors.includes(hit.slug)) {
      sectors.push(hit.slug);
    }
    detected.push({ at: start, token: { type: hit.type, value: hit.slug, text: spanText(start, end) } });
    mark(start, end);
    i = end - 1;
  }

  // 3) Sisa kata = residual (tanpa kata bantu).
  const residual = tokens
    .filter((t, k) => !used[k] && !STOPWORDS.has(t) && t !== "-")
    .join(" ")
    .trim();

  const result: ParsedQuery = {
    sectors,
    districts,
    residual,
    detected: detected.sort((x, y) => x.at - y.at).map((d) => d.token),
  };
  if (minJuta !== undefined) result.minJuta = minJuta;
  if (maxJuta !== undefined) result.maxJuta = maxJuta;
  return result;
}
