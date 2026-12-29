import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { OpportunityCardData } from "@/lib/data/opportunities";
import { formatNumber, namaKelompokSaja } from "@/lib/format";
import { CompareButton } from "./compare-button";
import { isSvg } from "./container";
import { SaveButton } from "./save-button";
import { SectorIcon } from "./sector-icon";

/**
 * Kartu peluang bersama: foto 3:2 dari database, lalu nilai investasi sebagai angka terbesar.
 * Seluruh kartu bisa diklik lewat tautan judul; tombol Simpan dan Bandingkan ada di atasnya.
 * Sertakan <KeteranganFoto /> sekali di bawah daftar kartu.
 */
export function KartuPeluang({
  peluang: o,
  sizes,
  masuk,
  tersimpan,
  utama = false,
}: {
  peluang: OpportunityCardData;
  /** Lebar foto di tata letak pemakainya (atribut sizes next/image). */
  sizes: string;
  masuk: boolean;
  tersimpan: boolean;
  /** Kartu pertama yang langsung terlihat: fotonya tidak ditunda. */
  utama?: boolean;
}) {
  const t = useTranslations("peluang.card");
  const ta = useTranslations("pencarianAi");
  const locale = useLocale();

  return (
    <article className="kartu kartu-peluang">
      <div className="kartu-gambar">
        <Image
          src={o.imageSrc}
          alt={o.imageAlt}
          fill
          sizes={sizes}
          loading={utama ? "eager" : undefined}
          fetchPriority={utama ? "high" : undefined}
          unoptimized={isSvg(o.imageSrc)}
        />
        <span className="kartu-sektor">
          <SectorIcon name={o.sectorIcon} />
          {o.sectorName}
        </span>
      </div>
      {/* Judul lebih dulu di urutan baca dan fokus; nilai dan tombol dinaikkan lewat CSS. */}
      <h3>
        <Link href={`/peluang/${o.slug}`}>{o.title}</Link>
      </h3>
      <p className="kartu-nilai">
        <span className="sr-only">{t("value")}: </span>
        {o.valueShort}
      </p>
      <p className="kartu-ket">
        <span>{o.districtName}</span>
        {o.clusterLabel ? <span>{t("cluster", { name: namaKelompokSaja(o.clusterLabel) })}</span> : null}
        {o.relevance !== undefined ? (
          <span className="kartu-relevansi">
            <span aria-hidden="true">
              {ta("relevanceLabel")} {o.relevance}
            </span>
            <span className="sr-only">{ta("relevanceAria", { score: o.relevance })}</span>
          </span>
        ) : null}
      </p>
      <dl className="kartu-angka">
        <div>
          <dt>{t("estRoi")}</dt>
          <dd>{formatNumber(o.estRoiPercent, locale)}%</dd>
        </div>
        <div>
          <dt>{t("estPayback")}</dt>
          <dd>{t("years", { n: o.paybackYears })}</dd>
        </div>
      </dl>
      <div className="kartu-aksi">
        <SaveButton
          opportunityId={o.id}
          initialSaved={tersimpan}
          isLoggedIn={masuk}
          varian="ikon"
          judul={o.title}
        />
        <CompareButton id={o.id} varian="ikon" judul={o.title} />
      </div>
    </article>
  );
}

/** Wajib tampil di dekat foto peluang: fotonya ilustrasi, bukan lokasi sebenarnya. */
export function KeteranganFoto() {
  const t = useTranslations("peluang.card");
  return <p className="ket-foto">{t("photoNote")}</p>;
}
