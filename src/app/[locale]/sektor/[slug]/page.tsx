import type { Metadata } from "next";
import Image from "next/image";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { KontakDinas } from "@/components/jelajah/kontak-dinas";
import { PanggungDetailSektor } from "@/components/jelajah/panggung-detail-sektor";
import { AngkaBesar } from "@/components/site/angka-besar";
import { CompareButton } from "@/components/site/compare-button";
import { isSvg } from "@/components/site/container";
import { KeteranganFoto } from "@/components/site/kartu-peluang";
import { SaveButton } from "@/components/site/save-button";
import { SectorIcon } from "@/components/site/sector-icon";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getStatusSimpan } from "@/lib/data/beranda";
import {
  baris as keBaris,
  getSektorUrut,
  perKecamatan,
  tulisRingkasan,
} from "@/lib/data/jelajah";
import { toCard } from "@/lib/data/opportunities";
import { formatNumber, pecahRupiah } from "@/lib/format";
import { ringkas } from "@/lib/peluang/saring";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/sektor/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const s = (await getSektorUrut()).find((x) => x.slug === slug);
  if (!s) return {};
  return locale === "en"
    ? { title: s.nameEn, description: s.descriptionEn }
    : { title: s.nameId, description: s.descriptionId };
}

export default async function SektorDetailPage({
  params,
}: PageProps<"/[locale]/sektor/[slug]">) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const [urut, t, tu, tp, tb] = await Promise.all([
    getSektorUrut(),
    getTranslations("jelajah.sektor"),
    getTranslations("jelajah.umum"),
    getTranslations("jelajah.peta"),
    getTranslations("content.breadcrumb"),
  ]);
  const ke = urut.findIndex((x) => x.slug === slug);
  if (ke === -1) notFound();
  const s = urut[ke];
  const { masuk, tersimpan } = await getStatusSimpan(s.peluang.map((o) => o.id));

  const en = locale === "en";
  const nama = (x: { nameId: string; nameEn: string }) => (en ? x.nameEn : x.nameId);
  const angka = (n: number) => formatNumber(n, locale);
  const tahun = (rentang: string) => tu("rentangTahun", { rentang });
  const r = ringkas(s.peluang.map(keBaris));
  const ringkasan = r && tulisRingkasan(r, locale, tahun);
  const sebelum = urut[(ke + urut.length - 1) % urut.length];
  const sesudah = urut[(ke + 1) % urut.length];

  const kepala = (
    <header className="detail-kepala">
      <nav aria-label="Breadcrumb" className="remah">
        <Link href="/">{tb("home")}</Link>
        <span aria-hidden="true">/</span>
        <Link href="/sektor">{t("judul")}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{nama(s)}</span>
      </nav>
      <h1>{nama(s)}</h1>
      <p className="pengantar">{en ? s.descriptionEn : s.descriptionId}</p>
      <div className="nilai-utama">
        <p>{tu("total")}</p>
        <AngkaBesar nilai={pecahRupiah(s.total, locale)} langsung />
      </div>
      {ringkasan ? (
        <dl className="fakta">
          {[
            [tu("peluang"), angka(s.peluang.length)],
            [tu("roi"), ringkasan.roi],
            [tu("balikModal"), ringkasan.balikModal],
            ...(ringkasan.pekerja ? [[tu("pekerja"), ringkasan.pekerja]] : []),
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </header>
  );

  const dinas = (
    <>
      {s.peluang.length > 0 ? <KeteranganFoto /> : <p className="bagian-kosong">{tu("kosong")}</p>}
      <section className="detail-dinas" aria-labelledby="dinas-judul">
        <h2 id="dinas-judul">{t("dinasSatu")}</h2>
        <div>
          <h3>{nama(s.agency)}</h3>
          <KontakDinas email={s.agency.email} telepon={s.agency.phone} />
          <Link className="tombol" href="/inquiry">
            {t("inquiry")}
          </Link>
        </div>
      </section>
    </>
  );

  return (
    <div className="halaman">
      <PanggungDetailSektor
        key={s.slug}
        labelPeta={tp("label")}
        kecamatan={perKecamatan(s.peluang).map((k) => ({
          ...k,
          teks: tu("jumlah", { n: k.jumlah }),
        }))}
        atas={kepala}
        bawah={dinas}
        baris={s.peluang.map((o) => {
          const k = toCard(o, locale);
          return {
            id: o.id,
            kecamatan: k.districtSlug,
            isi: (
              <>
                <div className="baris-foto">
                  <Image
                    src={k.imageSrc}
                    alt={k.imageAlt}
                    fill
                    sizes="148px"
                    unoptimized={isSvg(k.imageSrc)}
                  />
                </div>
                <div className="baris-judul">
                  <h3>
                    <Link href={`/peluang/${k.slug}`}>{k.title}</Link>
                  </h3>
                  <p>{k.districtName}</p>
                </div>
                <dl>
                  <div className="baris-nilai">
                    <dt>{tu("nilai")}</dt>
                    <dd>{k.valueShort}</dd>
                  </div>
                  <div>
                    <dt>{tu("roi")}</dt>
                    <dd>{angka(k.estRoiPercent)}%</dd>
                  </div>
                  <div>
                    <dt>{tu("balikModal")}</dt>
                    <dd>{tahun(angka(k.paybackYears))}</dd>
                  </div>
                  {o.jobsEstimate !== null ? (
                    <div>
                      <dt>{tu("pekerja")}</dt>
                      <dd>{angka(o.jobsEstimate)}</dd>
                    </div>
                  ) : null}
                </dl>
                <p className="baris-ringkas">{en ? o.summaryEn : o.summaryId}</p>
                <div className="baris-aksi">
                  <SaveButton
                    opportunityId={k.id}
                    initialSaved={tersimpan.has(k.id)}
                    isLoggedIn={masuk}
                    varian="ikon"
                    judul={k.title}
                  />
                  <CompareButton id={k.id} varian="ikon" judul={k.title} />
                </div>
              </>
            ),
          };
        })}
      />

      {urut.length > 1 ? (
        <nav className="sektor-lain" aria-label={t("lain")}>
          <Link href={`/sektor/${sebelum.slug}`}>
            <SectorIcon name={sebelum.icon} />
            <span>
              <small>{t("sebelumnya")}</small>
              {nama(sebelum)}
            </span>
          </Link>
          <Link href={`/sektor/${sesudah.slug}`}>
            <span>
              <small>{t("berikutnya")}</small>
              {nama(sesudah)}
            </span>
            <SectorIcon name={sesudah.icon} />
          </Link>
        </nav>
      ) : null}
    </div>
  );
}
