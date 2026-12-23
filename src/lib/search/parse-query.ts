// Parser kueri bahasa alami → filter peluang (PRD 5.2 FR-AI-01).
// Fungsi MURNI: tanpa akses database. Kamus sektor/kecamatan disuplai pemanggil
// (lihat ./dictionary.ts) agar mudah diuji.
//
// Contoh: "lahan perikanan di bawah 500 juta"
//   → sectors ["perikanan"], maxJuta 500, residual "lahan".
//
// Tahan typo (FR-AI-02): kata yang salah ketik dicocokkan ke kamus/kosakata
// memakai jarak edit dengan batas konservatif (lihat ./edit-distance.ts).
// Nonaktif dengan opts.fuzzy = false.

import { COMMON_WORDS } from "./common-words";
import { editDistance, fuzzyThreshold } from "./edit-distance";

export type SearchDictionary = {
  /** Nama id/en + sinonim, sudah digabung oleh pemanggil. */
  sectors: { slug: string; names: string[] }[];
  districts: { slug: string; names: string[] }[];
  /**
   * Kata nyata dari judul/ringkasan peluang (huruf kecil, tanpa diakritik).
   * Dipakai sebagai pengaman (kata nyata tidak dikoreksi) dan sasaran koreksi kata kunci.
   */
  vocabulary?: string[];
};

export type DetectedToken = {
  type: "sector" | "district" | "min" | "max";
  value: string | number;
  /** Potongan kueri (sesudah dinormalisasi: huruf kecil, spasi rapat). */
  text: string;
  /** Ada bila token ini hasil koreksi typo; `to` = frasa kamus yang dicocokkan. */
  corrected?: { to: string };
};

export type Correction = {
  /** Teks ketikan (sesudah dinormalisasi). */
  from: string;
  to: string;
  kind: "sector" | "district" | "keyword";
};

export type ParsedQuery = {
  sectors: string[];
  districts: string[];
  minJuta?: number;
  maxJuta?: number;
  residual: string;
  detected: DetectedToken[];
  /** Hanya ada bila ada koreksi typo (tidak pernah berupa larik kosong). */
  corrections?: Correction[];
};

export type ParseOptions = {
  /** Koreksi typo; default true. false = perilaku persis seperti sebelum koreksi typo. */
  fuzzy?: boolean;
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

export function parseSearchQuery(
  raw: string,
  dict: SearchDictionary,
  opts?: ParseOptions,
): ParsedQuery {
  try {
    return parseInner(typeof raw === "string" ? raw : "", dict, opts?.fuzzy !== false);
  } catch {
    return emptyResult();
  }
}

// ---------------------------------------------------------------------------
// Koreksi typo
// ---------------------------------------------------------------------------

/** Token yang tidak boleh ikut dalam jendela koreksi kamus. */
const FUZZY_BLOCKED = new Set<string>([
  ...STOPWORDS,
  ...Object.keys(UNITS),
  ...[...MAX_INDICATORS, ...MIN_INDICATORS].flatMap((p) => p.split(" ")),
  ...RANGE_OPENERS,
  ...RANGE_CONNECTORS_AFTER_OPENER,
  ...DISTRICT_PREFIXES,
  "rp",
]);

const LETTERS_ONLY_RE = /^[a-z]+$/;

/**
 * Frasa kamus (sektor/kecamatan/sinonim) yang lebih pendek dari ini hanya cocok
 * persis. Kata pendek terlalu mudah "tertarik" ke kata nyata lain yang berjarak
 * satu huruf: 5 huruf ("pasir" → "pasar", "utang" → "udang", "motel" → "hotel")
 * dan juga kata umum 6 huruf ("tampak" → "tambak", "report" → "resort").
 */
const PHRASE_FUZZY_MIN_LETTERS = 7;

function letterCount(words: string[]): number {
  return words.reduce((n, w) => n + w.length, 0);
}

/**
 * Cari frasa kamus terdekat untuk jendela token mulai posisi `i`.
 * Mengembalikan null bila tidak ada kandidat, atau bila kandidat terbaik
 * seri antara (type, slug) yang berbeda.
 */
function fuzzyPhraseAt(
  tokens: string[],
  i: number,
  used: boolean[],
  phrases: Phrase[],
  vocabulary: Set<string>,
): { phrase: Phrase; end: number } | null {
  let best: { phrase: Phrase; end: number; dist: number } | null = null;
  let tie = false;

  for (const p of phrases) {
    const n = p.words.length;
    const end = i + n;
    if (end > tokens.length) continue;
    const window = tokens.slice(i, end);
    let ok = true;
    for (let k = 0; k < n; k++) {
      const w = window[k];
      if (used[i + k] || FUZZY_BLOCKED.has(w) || !LETTERS_ONLY_RE.test(w)) {
        ok = false;
        break;
      }
    }
    if (!ok || letterCount(window) < 5) continue;
    // Pengaman: satu kata yang memang ada di kosakata adalah kata nyata.
    // Kata umum bahasa Indonesia ("tampak", "pasir") juga kata nyata.
    if (n === 1 && (vocabulary.has(window[0]) || COMMON_WORDS.has(window[0]))) continue;

    const phraseLetters = letterCount(p.words);
    const max = phraseLetters < PHRASE_FUZZY_MIN_LETTERS ? 0 : fuzzyThreshold(phraseLetters);
    if (max === 0) continue;
    const dist = editDistance(window.join(" "), p.words.join(" "), max);
    if (dist > max || dist === 0) continue;

    if (!best || dist < best.dist) {
      best = { phrase: p, end, dist };
      tie = false;
    } else if (
      dist === best.dist &&
      (p.type !== best.phrase.type || p.slug !== best.phrase.slug)
    ) {
      tie = true;
    }
  }
  return best && !tie ? { phrase: best.phrase, end: best.end } : null;
}

/** Kata kosakata terdekat yang unik untuk satu kata kunci, atau null. */
function fuzzyKeyword(token: string, vocabulary: string[], vocabSet: Set<string>): string | null {
  if (token.length < 5 || !LETTERS_ONLY_RE.test(token) || vocabSet.has(token)) return null;
  // Kata umum bahasa Indonesia tidak dikoreksi ke kata kosakata listing.
  if (COMMON_WORDS.has(token)) return null;
  // Potongan dari kata nyata (mis. "budi" dari "budidaya") tidak dikoreksi.
  if (vocabulary.some((v) => v.includes(token))) return null;
  const max = fuzzyThreshold(token.length);
  let best: string | null = null;
  let bestDist = max + 1;
  let tie = false;
  for (const v of vocabulary) {
    if (Math.abs(v.length - token.length) > max) continue;
    const d = editDistance(token, v, max);
    if (d > max) continue;
    if (d < bestDist) {
      best = v;
      bestDist = d;
      tie = false;
    } else if (d === bestDist && v !== best) {
      tie = true;
    }
  }
  return best && !tie ? best : null;
}

function parseInner(raw: string, dict: SearchDictionary, fuzzy: boolean): ParsedQuery {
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
  const corrections: Correction[] = [];
  const vocabulary = fuzzy && Array.isArray(dict?.vocabulary) ? dict.vocabulary : [];
  const vocabSet = new Set(vocabulary);

  const accept = (hit: Phrase, i: number, end: number, correctedTo?: string) => {
    let start = i;
    if (hit.type === "district") {
      if (start > 0 && !used[start - 1] && DISTRICT_PREFIXES.has(tokens[start - 1])) start--;
      if (!districts.includes(hit.slug)) districts.push(hit.slug);
    } else if (!sectors.includes(hit.slug)) {
      sectors.push(hit.slug);
    }
    const token: DetectedToken = { type: hit.type, value: hit.slug, text: spanText(start, end) };
    if (correctedTo !== undefined) {
      token.corrected = { to: correctedTo };
      corrections.push({ from: spanText(i, end), to: correctedTo, kind: hit.type });
    }
    detected.push({ at: start, token });
    mark(start, end);
  };

  // 2a) Kecocokan persis.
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
    const end = i + hit.words.length;
    accept(hit, i, end);
    i = end - 1;
  }

  // 2b) Koreksi typo atas posisi yang tidak punya kecocokan persis. Dijalankan
  // sesudah 2a agar jendela fuzzy tidak "mencuri" kata yang cocok persis.
  if (fuzzy) {
    for (let i = 0; i < tokens.length; i++) {
      if (used[i]) continue;
      const hit = fuzzyPhraseAt(tokens, i, used, phrases, vocabSet);
      if (!hit) continue;
      accept(hit.phrase, i, hit.end, hit.phrase.words.join(" "));
      i = hit.end - 1;
    }
  }

  // 3) Sisa kata = residual (tanpa kata bantu), dengan koreksi kata kunci dari kosakata.
  const residualTokens = tokens.filter((t, k) => !used[k] && !STOPWORDS.has(t) && t !== "-");
  if (vocabulary.length > 0) {
    for (let k = 0; k < residualTokens.length; k++) {
      const to = fuzzyKeyword(residualTokens[k], vocabulary, vocabSet);
      if (to === null) continue;
      corrections.push({ from: residualTokens[k], to, kind: "keyword" });
      residualTokens[k] = to;
    }
  }
  const residual = residualTokens.join(" ").trim();

  const result: ParsedQuery = {
    sectors,
    districts,
    residual,
    detected: detected.sort((x, y) => x.at - y.at).map((d) => d.token),
  };
  if (minJuta !== undefined) result.minJuta = minJuta;
  if (maxJuta !== undefined) result.maxJuta = maxJuta;
  if (corrections.length > 0) result.corrections = corrections;
  return result;
}
