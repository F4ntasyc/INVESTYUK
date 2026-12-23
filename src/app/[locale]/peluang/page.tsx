import {
  ChevronLeft,
  ChevronRight,
  Info,
  List,
  Map as MapIcon,
  Search,
  SearchX,
  Sparkles,
  X,
} from "lucide-react";
import type { Metadata } from "next";
import { after, connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CompareBar } from "@/components/listing/compare-bar";
import { FilterSidebar } from "@/components/listing/filter-sidebar";
import { OpportunityMap } from "@/components/map/opportunity-map";
import { container } from "@/components/site/container";
import { OpportunityCard } from "@/components/site/opportunity-card";
import { Button } from "@/components/ui/button";
import { getPathname, Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import {
  getRecommendOptions,
  queryOpportunities,
  type BudgetRange,
  type OpportunitySort,
} from "@/lib/data/opportunities";
import { logSearch } from "@/lib/search/log";
import { keywordTokens } from "@/lib/search/relevance";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/peluang">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "peluang" });
  return { title: t("title") };
}

function toArray(val: string | string[] | undefined): string[] {
  if (!val) return [];
  return (Array.isArray(val) ? val : [val]).map((s) => s.trim()).filter(Boolean);
}

function buildQuery(
  base: Record<string, string | string[] | undefined>,
  patch: Record<string, string | string[] | undefined>,
) {
  const out: Record<string, string | string[]> = {};
  const merged = { ...base, ...patch };
  for (const [k, v] of Object.entries(merged)) {
    if (v === undefined || v === "" || (Array.isArray(v) && v.length === 0)) continue;
    out[k] = v;
  }
  return out;
}

/** Jalankan `run` dan ukur durasinya (ms) untuk SearchLog. */
async function withDuration<T>(run: () => Promise<T>): Promise<[T, number]> {
  const start = performance.now();
  const value = await run();
  return [value, Math.round(performance.now() - start)];
}

const VALID_BUDGETS: BudgetRange[] = ["kecil", "menengah", "besar"];
const VALID_SORTS: OpportunitySort[] = ["relevan", "terbaru", "nilai-asc", "nilai-desc"];

export default async function PeluangPage({
  params,
  searchParams,
}: PageProps<"/[locale]/peluang">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim().slice(0, 100);
  const focusSearch = sp.fokus === "cari";
  const selectedSectors = toArray(sp.sektor);
  const selectedDistricts = toArray(sp.kecamatan);
  // Kunci token terdeteksi yang dihapus pengguna (chip "terdeteksi"); hanya berarti bila ada q.
  const ignore = q ? toArray(sp.abaikan) : [];
  // "persis=1": cari persis seperti yang diketik, tanpa koreksi typo (FR-AI-02).
  const exact = q !== "" && sp.persis === "1";
  const budgetRaw = typeof sp.modal === "string" ? sp.modal : undefined;
  const budget = VALID_BUDGETS.find((b) => b === budgetRaw);
  const minRaw = typeof sp.min === "string" && sp.min !== "" ? Number(sp.min) : undefined;
  const maxRaw = typeof sp.maks === "string" && sp.maks !== "" ? Number(sp.maks) : undefined;
  const minJuta = minRaw !== undefined && Number.isFinite(minRaw) && minRaw >= 0 ? minRaw : undefined;
  const maxJuta = maxRaw !== undefined && Number.isFinite(maxRaw) && maxRaw >= 0 ? maxRaw : undefined;
  const clusterRaw = typeof sp.kelompok === "string" ? Number(sp.kelompok) : undefined;
  const clusterId =
    clusterRaw !== undefined && Number.isInteger(clusterRaw) && clusterRaw > 0
      ? clusterRaw
      : undefined;
  const sortRaw = typeof sp.urut === "string" ? sp.urut : "relevan";
  const sort: OpportunitySort = VALID_SORTS.find((s) => s === sortRaw) ?? "relevan";
  const view: "list" | "peta" = sp.tampilan === "peta" ? "peta" : "list";
  const pageRaw = typeof sp.hal === "string" ? Number(sp.hal) : 1;
  const page = Number.isInteger(pageRaw) && pageRaw > 0 ? pageRaw : 1;

  const [t, tl, tf, ta, options, [results, searchMs]] = await Promise.all([
    getTranslations("peluang"),
    getTranslations("listing"),
    getTranslations("footer"),
    getTranslations("pencarianAi"),
    getRecommendOptions(locale),
    withDuration(() => queryOpportunities(locale, {
      q,
      sectors: selectedSectors,
      districts: selectedDistricts,
      budget,
      minJuta,
      maxJuta,
      clusterId,
      sort,
      page,
      pageSize: 12,
      includeMarkers: view === "peta",
      ignore,
      exact,
    })),
  ]);

  // Catat pencarian (FR-AI-01) sesudah respons terkirim; tidak menghambat halaman.
  if (q && page === 1) {
    after(() =>
      logSearch({
        queryText: q,
        // Kata ketikan asli dari token terkoreksi TIDAK disimpan (bisa memuat data
        // pribadi): teks token diganti hasil koreksinya, dan hanya "to" yang dicatat.
        parsedFilters: {
          detected: (results.search?.detected ?? []).map((d) =>
            d.corrected ? { ...d, text: d.corrected.to } : d,
          ),
          relaxed: results.search?.relaxed ?? false,
          corrected: results.search?.corrections?.length ?? 0,
          correctedTo: (results.search?.corrections ?? []).map((c) => c.to),
        },
        resultCount: results.total,
        locale,
        durationMs: searchMs,
      }),
    );
  }

  const baseQuery: Record<string, string | string[] | undefined> = {
    q: q || undefined,
    sektor: selectedSectors.length ? selectedSectors : undefined,
    kecamatan: selectedDistricts.length ? selectedDistricts : undefined,
    modal: budget,
    min: minJuta !== undefined ? String(minJuta) : undefined,
    maks: maxJuta !== undefined ? String(maxJuta) : undefined,
    kelompok: clusterId !== undefined ? String(clusterId) : undefined,
    urut: sort !== "relevan" ? sort : undefined,
    tampilan: view === "peta" ? "peta" : undefined,
    abaikan: ignore.length ? ignore : undefined,
    persis: exact ? "1" : undefined,
  };

  const sectorLabel = new Map(options.sectors.map((s) => [s.value, s.label]));
  const districtLabel = new Map(options.districts.map((d) => [d.value, d.label]));
  const clusterLabel = new Map(options.clusters.map((c) => [c.id, c.label]));
  const budgetLabels: Record<BudgetRange, string> = {
    kecil: tl("budgetSmall"),
    menengah: tl("budgetMedium"),
    besar: tl("budgetLarge"),
  };

  const chips: {
    key: string;
    label: string;
    hrefQuery: Record<string, string | string[]>;
    detected?: boolean;
  }[] = [];
  if (q) {
    chips.push({
      key: "q",
      label: `“${q}”`,
      hrefQuery: buildQuery(baseQuery, { q: undefined, abaikan: undefined, persis: undefined }),
    });
  }
  for (const s of selectedSectors) {
    chips.push({
      key: `s-${s}`,
      label: sectorLabel.get(s) ?? s,
      hrefQuery: buildQuery(baseQuery, { sektor: selectedSectors.filter((x) => x !== s) }),
    });
  }
  for (const d of selectedDistricts) {
    chips.push({
      key: `d-${d}`,
      label: districtLabel.get(d) ?? d,
      hrefQuery: buildQuery(baseQuery, { kecamatan: selectedDistricts.filter((x) => x !== d) }),
    });
  }
  if (budget) {
    chips.push({
      key: "budget",
      label: budgetLabels[budget],
      hrefQuery: buildQuery(baseQuery, { modal: undefined }),
    });
  }
  if (minJuta !== undefined) {
    chips.push({
      key: "min",
      label: `≥ Rp${minJuta} jt`,
      hrefQuery: buildQuery(baseQuery, { min: undefined }),
    });
  }
  if (maxJuta !== undefined) {
    chips.push({
      key: "max",
      label: `≤ Rp${maxJuta} jt`,
      hrefQuery: buildQuery(baseQuery, { maks: undefined }),
    });
  }
  if (clusterId !== undefined) {
    chips.push({
      key: "cluster",
      label: clusterLabel.get(clusterId) ?? `#${clusterId}`,
      hrefQuery: buildQuery(baseQuery, { kelompok: undefined }),
    });
  }
  // Chip terdeteksi dari kalimat (FR-AI-05). Hapus = tambah key ke "abaikan".
  // Dilewati bila filter yang sama sudah tampil sebagai chip eksplisit dari URL,
  // dan satu chip per key (mis. "pabrik pengolahan" → satu chip Industri).
  const shownDetected = new Set<string>();
  for (const token of results.search?.detected ?? []) {
    if (shownDetected.has(token.key)) continue;
    let label: string;
    if (token.type === "sector") {
      if (selectedSectors.includes(String(token.value))) continue;
      label = sectorLabel.get(String(token.value)) ?? String(token.value);
    } else if (token.type === "district") {
      if (selectedDistricts.includes(String(token.value))) continue;
      label = districtLabel.get(String(token.value)) ?? String(token.value);
    } else if (token.type === "min") {
      if (minJuta !== undefined) continue;
      label = `≥ Rp${token.value} jt`;
    } else {
      if (maxJuta !== undefined) continue;
      label = `≤ Rp${token.value} jt`;
    }
    shownDetected.add(token.key);
    chips.push({
      key: `ai-${token.key}`,
      label,
      detected: true,
      hrefQuery: buildQuery(baseQuery, { abaikan: [...ignore, token.key], hal: undefined }),
    });
  }
  // Koreksi typo yang ditampilkan: sektor/kecamatan memakai label opsi, kata kunci
  // memakai kata hasil koreksi.
  const corrections = !exact ? (results.search?.corrections ?? []) : [];
  const correctionTo = corrections.map((c) => {
    if (c.kind === "keyword") return c.to;
    const token = results.search?.detected.find(
      (d) => d.type === c.kind && d.corrected?.to === c.to,
    );
    const slug = token ? String(token.value) : "";
    const label = c.kind === "sector" ? sectorLabel.get(slug) : districtLabel.get(slug);
    return label ?? c.to;
  });
  const correctionJoin = ta("correctedJoin");
  const relaxedWords = results.search?.relaxed
    ? keywordTokens(results.search.residual)
        .map((w) => `“${w}”`)
        .join(", ")
    : "";

  return (
    <div className={`${container} py-12 pb-24 lg:py-16`}>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1>
      <p className="mt-3 max-w-2xl text-base text-text-2">{t("intro")}</p>

      {/* Kolom pencarian */}
      <form
        action={getPathname({ href: "/peluang", locale })}
        method="get"
        role="search"
        className="mt-8 flex max-w-3xl items-center gap-2 rounded-full border border-input bg-white p-1.5 pl-5 shadow-card focus-within:ring-3 focus-within:ring-ring"
      >
        {selectedSectors.map((s) => (
          <input key={`hs-${s}`} type="hidden" name="sektor" value={s} />
        ))}
        {selectedDistricts.map((d) => (
          <input key={`hd-${d}`} type="hidden" name="kecamatan" value={d} />
        ))}
        {/* "abaikan" & "persis" sengaja tidak dibawa: kueri baru mereset keduanya. */}
        {budget ? <input type="hidden" name="modal" value={budget} /> : null}
        {minJuta !== undefined ? <input type="hidden" name="min" value={String(minJuta)} /> : null}
        {maxJuta !== undefined ? <input type="hidden" name="maks" value={String(maxJuta)} /> : null}
        {clusterId !== undefined ? (
          <input type="hidden" name="kelompok" value={String(clusterId)} />
        ) : null}
        {sort !== "relevan" ? <input type="hidden" name="urut" value={sort} /> : null}
        {view === "peta" ? <input type="hidden" name="tampilan" value="peta" /> : null}
        <Search aria-hidden className="size-5 shrink-0 text-text-2" />
        <label htmlFor="cari" className="sr-only">
          {t("searchLabel")}
        </label>
        <input
          id="cari"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={100}
          autoFocus={focusSearch}
          placeholder={t("searchPlaceholder")}
          className="h-11 min-w-0 flex-1 bg-transparent text-base text-navy placeholder:text-text-2 focus-visible:outline-none"
        />
        <Button type="submit" className="h-11">
          {t("searchButton")}
        </Button>
      </form>

      <div className="mt-8 grid gap-8 lg:grid-cols-[270px_1fr]">
        <FilterSidebar
          sectors={options.sectors}
          districts={options.districts}
          clusters={options.clusters}
          current={{
            q,
            sectors: selectedSectors,
            districts: selectedDistricts,
            budget,
            minJuta: minJuta !== undefined ? String(minJuta) : undefined,
            maxJuta: maxJuta !== undefined ? String(maxJuta) : undefined,
            clusterId: clusterId !== undefined ? String(clusterId) : undefined,
            sort,
            view,
            ignore,
            exact,
          }}
        />

        <div className="min-w-0 space-y-5">
          {/* Toolbar: jumlah, urut, toggle Daftar/Peta */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-navy" aria-live="polite">
              {q
                ? t("countFor", { count: results.total, q })
                : t("count", { count: results.total })}
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-full border border-border bg-white p-1" role="group" aria-label={tl("viewLabel")}>
                <Link
                  href={{ pathname: "/peluang", query: buildQuery(baseQuery, { tampilan: undefined }) }}
                  aria-current={view === "list" ? "true" : undefined}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ${
                    view === "list" ? "bg-navy text-white" : "text-text-2 hover:text-navy"
                  }`}
                >
                  <List aria-hidden className="size-3.5" />
                  {tl("viewList")}
                </Link>
                <Link
                  href={{ pathname: "/peluang", query: buildQuery(baseQuery, { tampilan: "peta" }) }}
                  aria-current={view === "peta" ? "true" : undefined}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ${
                    view === "peta" ? "bg-navy text-white" : "text-text-2 hover:text-navy"
                  }`}
                >
                  <MapIcon aria-hidden className="size-3.5" />
                  {tl("viewMap")}
                </Link>
              </div>

              <div className="inline-flex flex-wrap items-center gap-1 text-xs">
                <span className="sr-only">{tl("sortLabel")}</span>
                {(
                  [
                    ["relevan", tl("sortRelevant")],
                    ["terbaru", tl("sortNewest")],
                    ["nilai-asc", tl("sortValueAsc")],
                    ["nilai-desc", tl("sortValueDesc")],
                  ] as const
                ).map(([value, label]) => (
                  <Link
                    key={value}
                    href={{
                      pathname: "/peluang",
                      query: buildQuery(baseQuery, {
                        urut: value === "relevan" ? undefined : value,
                        hal: undefined,
                      }),
                    }}
                    className={`inline-flex min-h-9 items-center rounded-full border px-3 font-medium ${
                      sort === value
                        ? "border-blue bg-tint-blue-soft text-blue"
                        : "border-border bg-white text-text-2 hover:border-navy hover:text-navy"
                    }`}
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Chip filter aktif */}
          {chips.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-text-2">{tl("activeFilters")}</span>
              {chips.map((chip) => (
                <Link
                  key={chip.key}
                  href={{ pathname: "/peluang", query: chip.hrefQuery }}
                  aria-label={
                    chip.detected
                      ? ta("detectedAria", { label: chip.label })
                      : tl("removeFilter", { label: chip.label })
                  }
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-blue/30 bg-tint-blue-soft px-3 text-xs font-semibold text-navy hover:bg-tint-blue"
                >
                  {chip.detected ? (
                    <>
                      <Sparkles aria-hidden className="size-3.5 text-blue" />
                      <span className="sr-only">{ta("detectedBadge")}: </span>
                    </>
                  ) : null}
                  {chip.label}
                  <X aria-hidden className="size-3.5 text-blue" />
                </Link>
              ))}
              <Link href="/peluang" className="px-2 text-xs font-semibold text-blue hover:underline">
                {tl("resetFilters")}
              </Link>
            </div>
          ) : null}

          {corrections.length > 0 ? (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-blue/20 bg-tint-blue-soft px-4 py-3 text-sm text-navy"
            >
              <Sparkles aria-hidden className="mt-0.5 size-4 shrink-0 text-blue" />
              <p>
                {ta("correctedNote", {
                  to: correctionTo.map((w) => `“${w}”`).join(correctionJoin),
                  from: corrections.map((c) => `“${c.from}”`).join(correctionJoin),
                })}{" "}
                <Link
                  href={{
                    pathname: "/peluang",
                    query: buildQuery(baseQuery, { persis: "1", hal: undefined }),
                  }}
                  className="font-semibold text-blue underline-offset-2 hover:underline"
                >
                  {ta("exactLink")}
                </Link>
              </p>
            </div>
          ) : null}

          {exact ? (
            <p role="status" className="text-xs text-text-2">
              {ta("exactActive")}{" "}
              <Link
                href={{
                  pathname: "/peluang",
                  query: buildQuery(baseQuery, { persis: undefined, hal: undefined }),
                }}
                className="font-semibold text-blue underline-offset-2 hover:underline"
              >
                {ta("exactBack")}
              </Link>
            </p>
          ) : null}

          {results.search?.relaxed ? (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-blue/20 bg-tint-blue-soft px-4 py-3 text-sm text-navy"
            >
              <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-blue" />
              <p>{ta("relaxedNote", { words: relaxedWords })}</p>
            </div>
          ) : null}

          {view === "peta" ? (
            <div className="space-y-4">
              <OpportunityMap markers={results.markers} height="34rem" />
              <p className="text-xs text-text-2">{t("note")}</p>
            </div>
          ) : results.items.length > 0 ? (
            <>
              <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {results.items.map((o, i) => (
                  <li key={o.id} className="flex">
                    <OpportunityCard opportunity={o} className="w-full" priority={i < 3} />
                  </li>
                ))}
              </ul>

              {results.totalPages > 1 ? (
                <nav
                  aria-label={tl("page", { page: results.page, total: results.totalPages })}
                  className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6"
                >
                  <p className="text-sm text-text-2">
                    {tl("page", { page: results.page, total: results.totalPages })}
                  </p>
                  <div className="flex items-center gap-2">
                    {results.page > 1 ? (
                      <Button asChild variant="outline" size="sm">
                        <Link
                          href={{
                            pathname: "/peluang",
                            query: buildQuery(baseQuery, {
                              hal: results.page === 2 ? undefined : String(results.page - 1),
                            }),
                          }}
                        >
                          <ChevronLeft aria-hidden />
                          {tl("prev")}
                        </Link>
                      </Button>
                    ) : null}
                    {results.page < results.totalPages ? (
                      <Button asChild variant="outline" size="sm">
                        <Link
                          href={{
                            pathname: "/peluang",
                            query: buildQuery(baseQuery, { hal: String(results.page + 1) }),
                          }}
                        >
                          {tl("next")}
                          <ChevronRight aria-hidden />
                        </Link>
                      </Button>
                    ) : null}
                  </div>
                </nav>
              ) : null}

              <p className="text-xs text-text-2">{t("note")}</p>
            </>
          ) : (
            <div className="flex flex-col items-start gap-4 rounded-card bg-section p-8">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-tint-blue text-icon-blue">
                <SearchX aria-hidden className="size-6" />
              </span>
              <h3 className="text-xl font-bold">
                {q ? t("emptyTitle", { q }) : t("emptyTitle", { q: "filter" })}
              </h3>
              <p className="max-w-xl text-text-2">{t("emptyBody")}</p>
              <Button asChild variant="outline">
                <Link href="/peluang">{tl("resetEmpty")}</Link>
              </Button>
            </div>
          )}

          <p className="text-xs text-text-2">{tf("disclaimer")}</p>
        </div>
      </div>

      <CompareBar />
    </div>
  );
}
