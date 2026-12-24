import type { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { formatJutaTepat } from "@/lib/format";

type Token = { key: string; type: string; value: string | number };

/**
 * Filter yang terbaca dari kalimat pencarian, sebagai label siap tampil. Satu label per
 * filter, walau beberapa kata menunjuk filter yang sama. `nama` memakai kunci "sector:<slug>"
 * dan "district:<slug>".
 */
export function chipCari(
  token: readonly Token[],
  nama: ReadonlyMap<string, string>,
  t: Awaited<ReturnType<typeof getTranslations<"beranda.hasil">>>,
  locale: Locale,
): { key: string; label: string }[] {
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
          : t(d.type === "min" ? "min" : "maks", {
              nilai: formatJutaTepat(Number(d.value), locale),
            }),
    );
  }
  return [...chip].map(([key, label]) => ({ key, label }));
}
