import { useTranslations } from "next-intl";
import type { PoinKriteria } from "@/lib/recommend/poin";
import { isi } from "@/lib/teks";

/** Poin tiap kriteria dengan garisnya; di rincian skor /rekomendasi. */
export function Poin({ poin }: { poin: PoinKriteria[] }) {
  const t = useTranslations("beranda.rekomendasi");
  return (
    <ul className="hasil-poin" aria-label={t("rincian")}>
      {poin.map(({ kriteria, nilai }) =>
        nilai ? (
          <li key={kriteria}>
            <span>{t(`kriteria.${kriteria}`)}</span>{" "}
            <i
              aria-hidden
              data-penuh={nilai.poin === nilai.penuh ? "" : undefined}
              style={
                { "--p": nilai.penuh ? nilai.poin / nilai.penuh : 0 } as React.CSSProperties
              }
            />
            <span>
              <b>{nilai.poin}</b> {isi(t.raw("dariPenuh"), { penuh: nilai.penuh })}
            </span>
          </li>
        ) : null,
      )}
    </ul>
  );
}
