import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DaftarIsi } from "@/components/content/daftar-isi";
import { GambarArtikel, KartuArtikel } from "@/components/content/kartu-artikel";
import { MarkdownView } from "@/components/content/markdown-view";
import { JedaLuarLayar } from "@/components/home/jeda-luar-layar";
import { KeteranganFoto } from "@/components/site/kartu-peluang";
import { gambarArtikel, lanjutArtikel } from "@/config/artikel";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getArticleDetail, getArticles } from "@/lib/data/content";
import { parseMarkdown } from "@/lib/markdown";

const JUMLAH_LAIN = 3;

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/edukasi/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const article = await getArticleDetail(locale, slug);
  if (!article) return {};
  return { title: article.title, description: article.excerpt };
}

export default async function EdukasiDetailPage({
  params,
}: PageProps<"/[locale]/edukasi/[slug]">) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const [artikel, { articles }, t, tk, tb] = await Promise.all([
    getArticleDetail(locale, slug),
    getArticles(locale),
    getTranslations("content.education"),
    getTranslations("content.education.categories"),
    getTranslations("content.breadcrumb"),
  ]);
  if (!artikel) notFound();

  const bagian = parseMarkdown(artikel.content).flatMap((b) =>
    b.type === "heading" && b.level === 2 ? [{ id: b.id, teks: b.text }] : [],
  );
  // Kategori yang sama lebih dulu; di dalamnya tetap yang terbaru dulu.
  const lain = articles
    .filter((a) => a.id !== artikel.id)
    .sort(
      (a, b) =>
        Number(b.category === artikel.category) - Number(a.category === artikel.category),
    )
    .slice(0, JUMLAH_LAIN);
  const lanjut = lanjutArtikel(slug);
  const berfoto = gambarArtikel(slug).foto !== null;
  const tanggal = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "id-ID", {
    dateStyle: "medium",
  });
  const kategori = artikel.category;

  return (
    <div className="halaman">
      <article id="bacaan">
        <header className="baca-kepala">
          <nav className="remah" aria-label={tb("education")}>
            <Link href="/edukasi">{tb("education")}</Link>
            {kategori ? (
              <>
                <span aria-hidden="true">/</span>
                <Link href={{ pathname: "/edukasi", query: { kategori } }}>
                  {tk.has(kategori as "dasar") ? tk(kategori as "dasar") : kategori}
                </Link>
              </>
            ) : null}
          </nav>
          <h1>{artikel.title}</h1>
          {artikel.excerpt ? <p className="pengantar">{artikel.excerpt}</p> : null}
          <p className="baca-info">
            {artikel.publishedAt ? (
              <time dateTime={artikel.publishedAt}>
                {tanggal.format(new Date(artikel.publishedAt))}
              </time>
            ) : null}
            <span>{t("readingTime", { minutes: artikel.readingMinutes })}</span>
          </p>
        </header>
        <JedaLuarLayar
          sebagai="div"
          className={berfoto ? "baca-gambar" : "baca-gambar baca-ilustrasi"}
        >
          <GambarArtikel slug={slug} sizes="90vw" utama />
        </JedaLuarLayar>
        {berfoto ? (
          <div className="baca-foto-ket">
            <KeteranganFoto />
          </div>
        ) : null}

        <div className="baca">
          <DaftarIsi judul={t("tocTitle")} isi={bagian} kemajuan="bacaan" />
          <div className="baca-isi">
            <MarkdownView
              content={artikel.content}
              className="space-y-5 text-[clamp(17px,1.25vw,19px)] leading-[1.72] text-text"
            />
            {/^\s*> /m.test(artikel.content) ? null : (
              <p className="ket-kecil">{t("disclaimer")}</p>
            )}
            <aside className="baca-lanjut" aria-labelledby="lanjut">
              <h2 id="lanjut">{t("nextTitle")}</h2>
              <Link className="tombol" href={lanjut.href}>
                {t(`next.${lanjut.teks}`)}
              </Link>
            </aside>
          </div>
        </div>
      </article>

      {lain.length > 0 ? (
        <section className="bagian bagian-muda" aria-labelledby="lain">
          <div className="bagian-judul">
            <h2 id="lain">{t("relatedTitle")}</h2>
            <Link href="/edukasi" className="tautan">
              {t("allArticles")}
            </Link>
          </div>
          <JedaLuarLayar className="artikel">
            {lain.map((a) => (
              <li key={a.id}>
                <KartuArtikel
                  artikel={a}
                  sizes="(width >= 900px) 30vw, (width > 600px) 45vw, 90vw"
                />
              </li>
            ))}
          </JedaLuarLayar>
          {lain.some((a) => gambarArtikel(a.slug).foto) ? <KeteranganFoto /> : null}
        </section>
      ) : null}
    </div>
  );
}
