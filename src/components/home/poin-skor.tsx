import { useTranslations } from "next-intl";
import type { PoinKriteria } from "@/lib/recommend/poin";
import { isi } from "@/lib/teks";

/** Poin tiap kriteria dengan garisnya; dipakai Beranda dan /rekomendasi. */
export function Poin({ poin }: { poin: PoinKriteria[] }) {
  const t = useTranslations("beranda.rekomendasi");
  return (
    <ul className="rek-poin" aria-label={t("rincian")}>
      {poin.map(({ kriteria, nilai }) => (
        <li key={kriteria} data-kosong={nilai ? undefined : ""}>
          <span>{t(`kriteria.${kriteria}`)}</span>{" "}
          <i
            aria-hidden
            data-penuh={nilai && nilai.poin === nilai.penuh ? "" : undefined}
            style={
              { "--p": nilai?.penuh ? nilai.poin / nilai.penuh : 0 } as React.CSSProperties
            }
          />
          <span>
            {nilai ? (
              <>
                <b>{nilai.poin}</b> {isi(t.raw("dariPenuh"), { penuh: nilai.penuh })}
              </>
            ) : (
              t("tidakDinilai")
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
