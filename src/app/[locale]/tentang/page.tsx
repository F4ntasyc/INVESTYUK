import { Database, MessageSquareText, ScanSearch, ShieldCheck, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TumbuhSaatTampak } from "@/components/home/tumbuh-saat-tampak";
import { AngkaBerputar } from "@/components/site/angka-besar";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getDasar } from "@/lib/data/jelajah";
import { bacaContoh, getKelompok } from "@/lib/data/tentang";
import { formatNumber } from "@/lib/format";
import { bobotUntuk } from "@/lib/keputusan/bobot";
import { PILIHAN_KOSONG } from "@/lib/keputusan/rekomendasi";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/tentang">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "content.about" });
  return { title: t("title"), description: t("intro") };
}

const IKON_FITUR = [Database, MessageSquareText, ScanSearch, ShieldCheck];

export default async function TentangPage({ params }: PageProps<"/[locale]/tentang">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const t = await getTranslations("content.about");
  const contoh = [t("ai.search.example"), t("ai.search.example2")];
  const [tf, tk, { terbit, sektor, kecamatan }, kelompok, ...chip] = await Promise.all([
    getTranslations("footer"),
    getTranslations("beranda.rekomendasi.kriteria"),
    getDasar(),
    getKelompok(locale),
    ...contoh.map((c) => bacaContoh(locale, c)),
  ]);
  const fitur = t.raw("features") as { title: string; desc: string }[];
  const angka = [
    { nama: t("opportunities"), nilai: terbit.length },
    { nama: t("districts"), nilai: kecamatan.length },
    { nama: t("sectors"), nilai: sektor.length },
  ];
  const bobot = bobotUntuk(PILIHAN_KOSONG).map(({ kriteria, nilai }) => ({
    kriteria,
    poin: nilai?.penuh ?? 0,
  }));
  const terbesar = Math.max(...bobot.map((b) => b.poin));

  return (
    <div className="halaman">
      <header className="baca-kepala">
        <h1>{t("title")}</h1>
        <p className="pengantar">{t("intro")}</p>
      </header>
      <dl className="tentang-angka" aria-label={t("numbers")}>
        {angka.map((a, i) => (
          <div key={a.nama}>
            <dt>{a.nama}</dt>
            <dd>
              <span className="sr-only">{formatNumber(a.nilai, locale)}</span>
              <span aria-hidden>
                <AngkaBerputar teks={formatNumber(a.nilai, locale)} urutan={i} />
              </span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="tentang-akademik">{t("academicNotice")}</p>

      <section className="bagian" aria-labelledby="fitur">
        <h2 id="fitur">{t("featuresTitle")}</h2>
        <ul className="tentang-fitur">
          {fitur.map((f, i) => {
            const Ikon = IKON_FITUR[i] ?? Sparkles;
            return (
              <li key={f.title}>
                <span className="kotak-ikon">
                  <Ikon aria-hidden />
                </span>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="bagian bagian-muda tentang-ai" aria-labelledby="ai">
        <div>
          <h2 id="ai">{t("aiTitle")}</h2>
          <p>{t("aiBody")}</p>
        </div>
        <ol>
          <li>
            <h3>{t("ai.search.title")}</h3>
            <p>{t("ai.search.desc", { contoh: contoh[0] })}</p>
            {contoh.map((kalimat, i) => (
              <p key={kalimat} className="tentang-baca">
                <q>{kalimat}</q>
                {chip[i].length > 0 ? (
                  <>
                    <span className="sr-only">{t("ai.search.read")}: </span>
                    {chip[i].map((c) => (
                      <span key={c.key}>
                        <Sparkles aria-hidden />
                        {c.label}
                      </span>
                    ))}
                  </>
                ) : null}
              </p>
            ))}
            <small>{t("ai.search.tech")}</small>
          </li>
          <li>
            <h3>{t("ai.recommend.title")}</h3>
            <p>{t("ai.recommend.desc")}</p>
            <div role="group" aria-label={t("ai.recommend.weights")}>
              <TumbuhSaatTampak className="tentang-bobot">
                {bobot.map(({ kriteria, poin }) => (
                  <div key={kriteria}>
                    <dt>{tk(kriteria)}</dt>
                    <dd>{poin}</dd>
                    <dd aria-hidden="true">
                      <i style={{ width: `${(100 * poin) / terbesar}%` }} />
                    </dd>
                  </div>
                ))}
              </TumbuhSaatTampak>
            </div>
            <small>{t("ai.recommend.tech")}</small>
          </li>
          <li>
            <h3>{t("ai.cluster.title")}</h3>
            <p>{t("ai.cluster.desc")}</p>
            {kelompok ? (
              <ul className="tentang-kelompok">
                {kelompok.map((k) => (
                  <li key={k.id}>
                    <Link href={{ pathname: "/peluang", query: { kelompok: k.id } }}>
                      <b>{formatNumber(k.jumlah, locale)}</b>
                      {k.nama}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
            <small>{t("ai.cluster.tech")}</small>
          </li>
        </ol>
      </section>

      <section className="bagian tentang-kontak" aria-labelledby="kontak">
        <h2 id="kontak">{t("contactTitle")}</h2>
        <p>
          {tf("agency")}, {tf("government")}
        </p>
        <p>{tf("address")}</p>
        <p className="kontak-dinas">
          <a href={`mailto:${tf("email")}`}>{tf("email")}</a>
          <a href={`tel:${tf("phone").replace(/\D/g, "")}`}>{tf("phone")}</a>
        </p>
        <div className="ajakan-tombol">
          <Link className="tombol" href="/inquiry">
            {t("ctaInquiry")}
          </Link>
          <Link className="tombol tombol-putih" href="/kebijakan-privasi">
            {t("ctaPrivacy")}
          </Link>
        </div>
      </section>
    </div>
  );
}
