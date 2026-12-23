import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { recommendAction } from "@/lib/actions/recommend";
import { aman } from "@/lib/data/beranda";
import { getRecommendOptions } from "@/lib/data/opportunities";
import { RekomendasiInteraktif } from "./rekomendasi-interaktif";

const AWAL = { sector: "perikanan", budget: "menengah", priority: "payback" } as const;

export async function Rekomendasi() {
  const t = await getTranslations("beranda.rekomendasi");
  const locale = (await getLocale()) as Locale;
  // Hasil awal lewat jalur yang sama dengan perubahan pilihan, dihitung di server.
  const form = new FormData();
  form.set("locale", locale);
  for (const [k, v] of Object.entries(AWAL)) form.set(k, v);
  const [opsi, awal] = await Promise.all([
    aman("pilihan rekomendasi", getRecommendOptions(locale)),
    aman("rekomendasi awal", recommendAction({ status: "error", pilihan: AWAL }, form)),
  ]);

  return (
    <section className="bagian bagian-muda" aria-labelledby="rekomendasi-title">
      <h2 id="rekomendasi-title">{t("judul")}</h2>
      <RekomendasiInteraktif
        sektor={opsi?.sectors ?? []}
        kecamatan={opsi?.districts ?? []}
        awal={awal ?? { status: "error", pilihan: AWAL }}
      />
      <Link href="/rekomendasi" className="tombol">
        {t("lengkap")}
      </Link>
    </section>
  );
}
