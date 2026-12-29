import { Check, X } from "lucide-react";
import { useTranslations } from "next-intl";
import type { FaktaUtama, Tanda } from "@/lib/recommend/tanda";

/** Sesuai atau tidaknya peluang dengan tiap pilihan; ikon dan teksnya sama-sama berbeda. */
export function TandaPilihan({ tanda }: { tanda: Tanda[] }) {
  const t = useTranslations("beranda.rekomendasi.tanda");
  if (tanda.length === 0) return null;
  return (
    <ul className="tanda-pilihan" aria-label={t("label")}>
      {tanda.map(({ kriteria, status }) => {
        const Ikon = status === "sesuai" ? Check : X;
        return (
          <li key={kriteria} data-sesuai={status === "sesuai" ? "" : undefined}>
            <Ikon aria-hidden />
            {t(`${kriteria}.${status}` as "sektor.sesuai")}
          </li>
        );
      })}
    </ul>
  );
}

/** "est. balik modal 3,6 tahun", "est. ROI 28%", atau "est. 12 pekerja". */
export function Fakta({ fakta }: { fakta: FaktaUtama }) {
  const t = useTranslations("beranda.rekomendasi.fakta");
  return <span>{t(fakta.jenis, { n: fakta.nilai })}</span>;
}
