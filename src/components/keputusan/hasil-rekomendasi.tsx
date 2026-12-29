import { ChevronDown } from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { CompareButton } from "@/components/site/compare-button";
import { isSvg } from "@/components/site/container";
import { SaveButton } from "@/components/site/save-button";
import { Fakta, TandaPilihan } from "@/components/site/tanda-pilihan";
import { Link } from "@/i18n/navigation";
import type { OpportunityCardData } from "@/lib/data/opportunities";
import { formatNumber } from "@/lib/format";
import { kecocokan, type PoinKriteria } from "@/lib/recommend/poin";
import type { FaktaUtama, Tanda } from "@/lib/recommend/tanda";
import { Poin } from "./poin-skor";

/** Satu hasil /rekomendasi. Peringkat pertama tampil besar, sisanya sebagai baris (lewat CSS). */
export function HasilRekomendasi({
  peluang: o,
  peringkat,
  skor,
  poin,
  tanda,
  fakta,
  alasan,
  pekerja,
  masuk,
  tersimpan,
}: {
  peluang: OpportunityCardData;
  peringkat: number;
  skor: number;
  /** Null bila tidak ada pilihan: tidak ada yang dinilai, jadi skornya tidak ditampilkan. */
  poin: PoinKriteria[] | null;
  tanda: Tanda[];
  fakta: FaktaUtama;
  alasan: string;
  pekerja: number | null;
  masuk: boolean;
  tersimpan: boolean;
}) {
  const t = useTranslations("keputusan");
  const tr = useTranslations("beranda.rekomendasi");
  const tk = useTranslations("peluang.card");
  const locale = useLocale();
  const roi = `${formatNumber(o.estRoiPercent, locale)}%`;
  const rincian = [
    [tk("estRoi"), roi],
    [tk("estPayback"), tk("years", { n: o.paybackYears })],
    ...(pekerja === null ? [] : [[t("rekomendasi.pekerja"), formatNumber(pekerja, locale)]]),
  ];

  return (
    <li className="hasil" data-id={o.id} data-kec={o.districtSlug}>
      <div className="hasil-foto">
        <Image
          src={o.imageSrc}
          alt={o.imageAlt}
          fill
          sizes={peringkat === 1 ? "(width > 1240px) 32vw, (width >= 900px) 55vw, 90vw" : "148px"}
          loading={peringkat === 1 ? "eager" : "lazy"}
          unoptimized={isSvg(o.imageSrc)}
        />
        <span className="hasil-nomor">
          <span className="sr-only">{t("rekomendasi.peringkat", { n: peringkat })}</span>
          <span aria-hidden="true">{peringkat}</span>
        </span>
      </div>
      <div className="hasil-info">
        <h3>
          <Link href={`/peluang/${o.slug}`}>{o.title}</Link>
        </h3>
        <p className="hasil-nilai">
          <span className="sr-only">{tk("value")}: </span>
          {o.valueShort}
        </p>
        <p className="hasil-tempat">
          {o.sectorName}, {o.districtName}
        </p>
        <p className="hasil-fakta">
          <Fakta fakta={fakta} />
        </p>
        <TandaPilihan tanda={tanda} />
      </div>
      <div className="hasil-samping">
        <p className="hasil-skor">
          <strong>{poin ? tr(`cocok.${kecocokan(skor)}`) : tr("belumDinilai")}</strong>{" "}
          <span>
            <b>{poin ? skor : roi}</b> {poin ? tr("dari100") : tr("estimasiRoi")}
          </span>
        </p>
        <div className="kartu-aksi">
          <SaveButton
            opportunityId={o.id}
            initialSaved={tersimpan}
            isLoggedIn={masuk}
            judul={o.title}
          />
          <CompareButton id={o.id} varian="ikon" judul={o.title} />
        </div>
      </div>
      {poin ? (
        <details className="hasil-rincian">
          <summary>
            {tr("rincian")}
            <span className="sr-only">: {o.title}</span>
            <ChevronDown aria-hidden />
          </summary>
          <p>{alasan}</p>
          <Poin poin={poin} />
          <dl>
            {rincian.map(([nama, nilai]) => (
              <div key={nama}>
                <dt>{nama}</dt>
                <dd>{nilai}</dd>
              </div>
            ))}
          </dl>
        </details>
      ) : null}
    </li>
  );
}
