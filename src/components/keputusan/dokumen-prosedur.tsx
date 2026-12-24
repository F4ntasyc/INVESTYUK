"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { SectorIcon } from "@/components/site/sector-icon";
import { Link } from "@/i18n/navigation";
import { MODAL } from "@/lib/peluang/kueri";
import type { BudgetPreset } from "@/lib/recommend/score";
import { isi } from "@/lib/teks";
import { useCentang } from "./centang";
import { DaftarSyarat } from "./daftar-syarat";

type Sektor = {
  slug: string;
  nama: string;
  ikon: string | null;
  /** Dokumen khusus sektor; null bila belum ditulis. */
  dokumen: string | null;
  /** Teks tautan ke peluang yang sesuai per besar modal; null bila tidak ada peluangnya. */
  sesuai: Record<BudgetPreset, string | null>;
};

/** Dokumen yang perlu disiapkan menurut sektor dan besar modal. */
export function DokumenProsedur({
  sektor,
  skala,
  awal,
  aksi,
}: {
  sektor: Sektor[];
  skala: Record<BudgetPreset, string[]>;
  awal: { sektor: string; modal: BudgetPreset };
  /** Alamat untuk pengiriman tanpa JavaScript. */
  aksi: string;
}) {
  const t = useTranslations("keputusan.prosedur");
  const tm = useTranslations("keputusan.rekomendasi");
  const [pilihan, setPilihan] = useState(awal);
  const siap = useCentang();
  const s = sektor.find((x) => x.slug === pilihan.sektor) ?? sektor[0];
  const { modal } = pilihan;

  const syarat = [
    ...skala[modal].map((teks, i) => ({ kunci: `umum:${modal}.${i}`, teks })),
    ...(s.dokumen ? [{ kunci: `umum:${s.slug}`, teks: s.dokumen }] : []),
  ];
  const jumlahSiap = syarat.filter((x) => siap.includes(x.kunci)).length;
  const sesuai = s.sesuai[modal];

  return (
    <div className="dokumen">
      <form method="get" action={`${aksi}#dokumen`} onSubmit={(e) => e.preventDefault()}>
        <h2 id="dokumen-judul">{t("dokumen")}</h2>
        <p>{t("dokumenKet")}</p>
        <fieldset>
          <legend>{t("sektor")}</legend>
          <div>
            {sektor.map((x) => (
              <label key={x.slug} className="pil">
                <input
                  type="radio"
                  name="sektor"
                  value={x.slug}
                  checked={x.slug === s.slug}
                  onChange={() => setPilihan({ ...pilihan, sektor: x.slug })}
                />
                <span>
                  <SectorIcon name={x.ikon} aria-hidden />
                  {x.nama}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>{t("modal")}</legend>
          <div>
            {MODAL.map((m) => (
              <label key={m} className="pil">
                <input
                  type="radio"
                  name="modal"
                  value={m}
                  checked={m === modal}
                  onChange={() => setPilihan({ ...pilihan, modal: m })}
                />
                <span>{tm(m)}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="tombol tanpa-js">
          {t("terapkan")}
        </button>
      </form>

      <div className="dokumen-hasil">
        <p className="dokumen-jumlah">
          <b key={syarat.length}>{syarat.length}</b> {t("jumlah")}
        </p>
        <p className="perlu-js" role="status">
          {jumlahSiap === syarat.length
            ? t("semuaSiap")
            : isi(t.raw("siap"), { n: jumlahSiap })}
        </p>
        <DaftarSyarat syarat={syarat} />
        {sesuai ? (
          <Link
            className="tautan"
            prefetch={false}
            href={{ pathname: "/peluang", query: { sektor: s.slug, modal } }}
          >
            {sesuai}
          </Link>
        ) : (
          <p className="dokumen-kosong">{t("belumSesuai")}</p>
        )}
      </div>
    </div>
  );
}
