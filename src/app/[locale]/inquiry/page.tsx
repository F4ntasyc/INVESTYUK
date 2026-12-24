import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PanggungInquiry } from "@/components/inquiry/panggung-inquiry";
import { RingkasanPeluang } from "@/components/inquiry/ringkasan-peluang";
import { KeteranganFoto } from "@/components/site/kartu-peluang";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth/session";
import { calonDari, getPilihanAwal } from "@/lib/data/banding";
import { getDinasUmum } from "@/lib/data/inquiry";
import { getDasar } from "@/lib/data/jelajah";
import { toCard } from "@/lib/data/opportunities";
import { formatNumber, pecahRupiah } from "@/lib/format";
import { TAHAP } from "@/lib/inquiry/tahap";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/inquiry">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "inquiry" });
  return { title: t("title"), description: t("intro") };
}

export default async function InquiryPage({
  params,
  searchParams,
}: PageProps<"/[locale]/inquiry">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const [{ peluang: slug }, t, tu, tk, ts, { terbit, sektor }, awal, user, umum] =
    await Promise.all([
      searchParams,
      getTranslations("inquiry"),
      getTranslations("jelajah.umum"),
      getTranslations("keputusan.umum"),
      getTranslations("track.statuses"),
      getDasar(),
      getPilihanAwal(locale, [], 40),
      getCurrentUser(),
      getDinasUmum(locale),
    ]);
  const o = terbit.find((p) => p.slug === slug);
  const kartu = o ? toCard(o, locale) : null;
  const dinas = sektor.find((s) => s.id === o?.sectorId)?.agency;
  const tebal = (isi: React.ReactNode) => <b>{isi}</b>;

  return (
    <div className="halaman">
      <PanggungInquiry
        aksi={getPathname({ href: "/inquiry", locale })}
        terpilih={o ? calonDari(o, locale) : null}
        awal={awal}
        nama={user?.name ?? ""}
        email={user?.email ?? ""}
        // Halaman ini dibuat ulang di setiap permintaan, jadi waktunya memang waktu sekarang.
        // eslint-disable-next-line react-hooks/purity
        dibuat={Date.now()}
        turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
        samping={
          <>
            {o && kartu ? (
              <div className="iq-ringkasan" key={o.slug}>
                <RingkasanPeluang
                  judul={kartu.title}
                  foto={kartu.imageSrc}
                  alt={kartu.imageAlt}
                  nilai={pecahRupiah(o.investmentValue, locale)}
                />
                <dl className="iq-angka">
                  <div>
                    <dt>{tu("roi")}</dt>
                    <dd>{formatNumber(kartu.estRoiPercent, locale)}%</dd>
                  </div>
                  <div>
                    <dt>{tu("balikModal")}</dt>
                    <dd>{tk("tahun", { n: formatNumber(kartu.paybackYears, locale) })}</dd>
                  </div>
                </dl>
                {dinas ? (
                  <p className="iq-dinas">
                    {t.rich("answeredBy", {
                      dinas: locale === "en" ? dinas.nameEn : dinas.nameId,
                      b: tebal,
                    })}
                  </p>
                ) : null}
                <KeteranganFoto />
              </div>
            ) : umum ? (
              <p className="iq-ringkasan iq-umum">
                {t.rich("generalAnsweredBy", { dinas: umum, b: tebal })}
              </p>
            ) : null}
            <h2>{t("nextTitle")}</h2>
            <ol className="iq-tahap">
              {TAHAP.map((s) => (
                <li key={s}>
                  <b>{ts(s)}</b>
                  <span>{t(`next.${s}`)}</span>
                </li>
              ))}
            </ol>
          </>
        }
      />
    </div>
  );
}
