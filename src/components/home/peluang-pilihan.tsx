import { getLocale, getTranslations } from "next-intl/server";
import { CompareButton } from "@/components/site/compare-button";
import { SaveButton } from "@/components/site/save-button";
import { SectorIcon } from "@/components/site/sector-icon";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { aman, getPeluangPilihan, getStatusSimpan, type KartuBeranda } from "@/lib/data/beranda";
import { Bergiliran } from "./bergiliran";
import { KecamatanTimbul } from "./kecamatan-timbul";

const JUMLAH = 4;

async function KartuPeluang({
  peluang: o,
  masuk,
  tersimpan,
}: {
  peluang: KartuBeranda;
  masuk: boolean;
  tersimpan: boolean;
}) {
  const t = await getTranslations("beranda.pilihan");
  return (
    <article className="kartu">
      <div className="kartu-gambar">
        <KecamatanTimbul slug={o.districtSlug} />
        <span className="kartu-sektor">
          <SectorIcon name={o.sectorIcon} />
          {o.sectorName}
        </span>
      </div>
      {/* Judul lebih dulu di urutan baca dan fokus; tombol diletakkan di atas gambar lewat CSS. */}
      <h3>
        <Link href={`/peluang/${o.slug}`}>{o.title}</Link>
      </h3>
      <p className="kartu-nilai">
        <span className="sr-only">{t("nilai")}: </span>
        {o.value}
      </p>
      <p className="kartu-ket">
        <span>{o.districtName}</span>
        {o.clusterLabel ? <span>{o.clusterLabel}</span> : null}
      </p>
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

export async function PeluangPilihan() {
  const t = await getTranslations("beranda.pilihan");
  const locale = (await getLocale()) as Locale;
  const peluang = (await aman("peluang pilihan", getPeluangPilihan(locale, JUMLAH))) ?? [];
  const status = await aman("status simpan", getStatusSimpan(peluang.map((o) => o.id)));

  return (
    <section className="bagian" aria-labelledby="pilihan-title">
      <div className="bagian-judul">
        <h2 id="pilihan-title">{t("judul")}</h2>
        <Link href="/peluang" className="tautan">
          {t("semua")}
        </Link>
      </div>
      {peluang.length > 0 ? (
        <Bergiliran className="pilihan">
          {peluang.map((o) => (
            <li key={o.id}>
              <KartuPeluang
                peluang={o}
                masuk={status?.masuk ?? false}
                tersimpan={status?.tersimpan.has(o.id) ?? false}
              />
            </li>
          ))}
        </Bergiliran>
      ) : (
        <p className="bagian-kosong">{t("kosong")}</p>
      )}
    </section>
  );
}
