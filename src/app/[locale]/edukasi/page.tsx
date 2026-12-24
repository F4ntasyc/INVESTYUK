import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { KartuArtikel } from "@/components/content/kartu-artikel";
import { JedaLuarLayar } from "@/components/home/jeda-luar-layar";
import { KeteranganFoto } from "@/components/site/kartu-peluang";
import { gambarArtikel } from "@/config/artikel";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getArticles } from "@/lib/data/content";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/edukasi">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "content.education" });
  return { title: t("title"), description: t("intro") };
}

export default async function EdukasiPage({
  params,
  searchParams,
}: PageProps<"/[locale]/edukasi">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const sp = await searchParams;
  const kategori = typeof sp.kategori === "string" ? sp.kategori.trim() || undefined : undefined;
  const [t, tk, { articles, categories }] = await Promise.all([
    getTranslations("content.education"),
    getTranslations("content.education.categories"),
    getArticles(locale, kategori),
  ]);
  const tanggal = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "id-ID", {
    dateStyle: "medium",
  });
  const pilihan = [
    { key: undefined, nama: t("allCategories"), count: categories.reduce((n, c) => n + c.count, 0) },
    ...categories.map((c) => ({
      ...c,
      nama: tk.has(c.key as "dasar") ? tk(c.key as "dasar") : c.key,
    })),
  ];

  return (
    <div className="halaman">
      <header className="baca-kepala">
        <h1>{t("title")}</h1>
        <p className="pengantar">{t("intro")}</p>
      </header>

      {categories.length > 0 ? (
        <nav className="kategori" aria-label={t("categoriesLabel")}>
          {pilihan.map((c) => (
            <Link
              key={c.key ?? ""}
              href={c.key ? { pathname: "/edukasi", query: { kategori: c.key } } : "/edukasi"}
              scroll={false}
              aria-current={c.key === kategori ? "page" : undefined}
            >
              {c.nama} <span>{c.count}</span>
            </Link>
          ))}
        </nav>
      ) : null}

      <div className="baca-daftar">
        {articles.length === 0 ? (
          <p className="bagian-kosong">{t("empty")}</p>
        ) : (
          <JedaLuarLayar className={kategori ? "artikel" : "artikel artikel-utama"}>
            {articles.map((a, i) => {
              const besar = i === 0 && !kategori;
              return (
                <li key={a.id}>
                  <KartuArtikel
                    artikel={a}
                    judul="h2"
                    ringkasan
                    tanggal={a.publishedAt ? tanggal.format(new Date(a.publishedAt)) : undefined}
                    utama={i === 0}
                    sizes={
                      besar
                        ? "(width >= 900px) 50vw, 90vw"
                        : "(width >= 900px) 30vw, (width > 600px) 45vw, 90vw"
                    }
                  />
                </li>
              );
            })}
          </JedaLuarLayar>
        )}
        {articles.some((a) => gambarArtikel(a.slug).foto) ? <KeteranganFoto /> : null}
      </div>
    </div>
  );
}
