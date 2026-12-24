import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { validasiCari, type HasilCari } from "@/lib/beranda/cari";
import { getClientIp, hashIp } from "@/lib/client-ip";
import { queryOpportunities } from "@/lib/data/opportunities";
import { formatRupiah, formatRupiahPendek } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

// Mengetik cepat = paling banyak beberapa permintaan per detik (jeda 200 ms di klien).
const BATAS = 120;
const JENDELA_MS = 60_000;
const tanpaSimpan = { "Cache-Control": "no-store" };

/**
 * Hasil langsung saat mengetik (hero dan navbar). SENGAJA tidak menulis SearchLog:
 * kueri setengah jadi bukan pencarian; log dicatat saat hasil dibuka di /peluang.
 */
export async function GET(request: NextRequest) {
  const kueri = validasiCari(request.nextUrl.searchParams);
  if (!kueri.ok) {
    return NextResponse.json({ galat: kueri.galat }, { status: 400, headers: tanpaSimpan });
  }

  const izin = rateLimit(`cari:${hashIp(await getClientIp())}`, BATAS, JENDELA_MS);
  if (!izin.ok) {
    return NextResponse.json(
      { galat: "terlalu-sering" },
      { status: 429, headers: { ...tanpaSimpan, "Retry-After": String(izin.retryAfterSec) } },
    );
  }

  const { q, locale } = kueri;
  try {
    const [t, res] = await Promise.all([
      getTranslations({ locale, namespace: "beranda.hasil" }),
      queryOpportunities(locale, { q, pageSize: 3, includeDistricts: true }),
    ]);
    const token = res.search?.detected ?? [];
    const slug = (tipe: string) =>
      token.filter((d) => d.type === tipe).map((d) => String(d.value));
    const [sektor, kecamatan] = await Promise.all([
      slug("sector").length
        ? prisma.sector.findMany({ where: { slug: { in: slug("sector") } } })
        : [],
      slug("district").length
        ? prisma.district.findMany({ where: { slug: { in: slug("district") } } })
        : [],
    ]);
    const nama = new Map<string, string>([
      ...sektor.map((s) => [`sector:${s.slug}`, locale === "en" ? s.nameEn : s.nameId] as const),
      ...kecamatan.map((d) => [`district:${d.slug}`, d.name] as const),
    ]);
    // Batas filter tidak boleh berubah karena pembulatan: bentuk pendek hanya bila tepat.
    const juta = (v: string | number) => {
      const rupiah = Math.round(Number(v) * 1e6);
      const langkah = rupiah >= 1e12 ? 1e10 : rupiah >= 1e9 ? 1e8 : 1e6;
      const format = rupiah % langkah === 0 ? formatRupiahPendek : formatRupiah;
      return format(BigInt(rupiah), locale);
    };

    // Satu chip per filter, walau beberapa kata menunjuk filter yang sama.
    const chip = new Map<string, string>();
    for (const d of token) {
      if (chip.has(d.key)) continue;
      const n = nama.get(`${d.type}:${d.value}`) ?? String(d.value);
      chip.set(
        d.key,
        d.type === "sector"
          ? t("sektor", { nama: n })
          : d.type === "district"
            ? t("kecamatan", { nama: n })
            : t(d.type === "min" ? "min" : "maks", { nilai: juta(d.value) }),
      );
    }

    const koreksi = res.search?.corrections ?? [];
    const ke = koreksi.map((c) => {
      const d = token.find((x) => x.type === c.kind && x.corrected?.to === c.to);
      return (d && nama.get(`${d.type}:${d.value}`)) ?? c.to;
    });

    const dilonggarkan = res.search?.relaxed ?? false;
    // Kata kunci tidak ditemukan dan tidak ada filter: /peluang menampilkan semua peluang,
    // tetapi di sini itu bukan hasil yang cocok.
    const kosong = dilonggarkan && chip.size === 0;

    const balasan: HasilCari = {
      total: kosong ? 0 : res.total,
      dilonggarkan,
      chip: [...chip].map(([key, label]) => ({ key, label })),
      koreksi: koreksi.length
        ? { dari: koreksi.map((c) => c.from).join(", "), ke: ke.join(", ") }
        : null,
      hasil: (kosong ? [] : res.items).map((o) => ({
        slug: o.slug,
        judul: o.title,
        kecamatan: o.districtName,
        kecamatanSlug: o.districtSlug,
        sektor: o.sectorName,
        sektorSlug: o.sectorSlug,
        nilai: o.valueShort,
      })),
      kecamatan: kosong ? [] : (res.districtSlugs ?? []),
    };
    return NextResponse.json(balasan, { headers: tanpaSimpan });
  } catch (error) {
    console.error("[cari]", error);
    return NextResponse.json({ galat: "server" }, { status: 500, headers: tanpaSimpan });
  }
}
