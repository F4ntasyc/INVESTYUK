import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AjakanBiru } from "@/components/jelajah/ajakan-biru";
import { DokumenProsedur } from "@/components/keputusan/dokumen-prosedur";
import { PanggungLangkah } from "@/components/keputusan/panggung-langkah";
import { getPathname, Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getProceduresData } from "@/lib/data/content";
import { baris, getDasar } from "@/lib/data/jelajah";
import { MODAL } from "@/lib/peluang/kueri";
import { cocok } from "@/lib/peluang/saring";
import type { BudgetPreset } from "@/lib/recommend/score";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/prosedur">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "keputusan.prosedur" });
  return { title: t("judul") };
}

/** Tujuan tiap langkah menurut stepOrder. Label dan teksnya ada di messages (prosedur.langkah). */
const TUJUAN: Record<string, string> = {
  1: "/peluang",
  2: "/inquiry",
  3: "/peluang?tampilan=peta",
  4: "https://oss.go.id",
  5: "#dokumen",
  6: "/sektor",
  7: "/lacak",
};

export default async function ProsedurPage({
  params,
  searchParams,
}: PageProps<"/[locale]/prosedur">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const [sp, t, tk, { steps, faqs }, { terbit, sektor }] = await Promise.all([
    searchParams,
    getTranslations("keputusan.prosedur"),
    getTranslations("keputusan"),
    getProceduresData(locale),
    getDasar(),
  ]);

  const semua = terbit.map(baris);
  const teksSesuai = (slug: string, modal: BudgetPreset) => {
    const n = semua.filter((b) =>
      cocok(b, { sektor: [slug], kecamatan: [], modal, kata: [] }),
    ).length;
    return n ? t("sesuai", { n }) : null;
  };

  // Langkah yang ditambahkan di database belum punya label, tetapi tetap tampil.
  const tautan = (urutan: number) => {
    const kunci = String(urutan) as "1";
    if (!TUJUAN[kunci] || !t.has(`langkah.${kunci}.label`)) return null;
    const ke = TUJUAN[kunci];
    const teks = t(`langkah.${kunci}.tautan`);
    return {
      label: t(`langkah.${kunci}.label`),
      isi: ke.startsWith("https:") ? (
        <a className="tautan" href={ke} target="_blank" rel="noopener noreferrer">
          {teks}
          <span className="sr-only"> ({t("tabBaru")})</span>
        </a>
      ) : ke.startsWith("#") ? (
        <a className="tautan" href={ke}>
          {teks}
        </a>
      ) : (
        <Link className="tautan" href={ke}>
          {teks}
        </Link>
      ),
    };
  };

  return (
    <div className="halaman prosedur">
      <header className="prosedur-kepala">
        <h1>{t("judul")}</h1>
        <p className="pengantar">{t("pengantar", { n: steps.length })}</p>
      </header>

      {steps.length > 0 ? (
        <PanggungLangkah
          nomor={steps.map((s) => s.order)}
          dari={t("dari", { n: steps.length })}
        >
          <ol>
            {steps.map((s) => {
              const lanjut = tautan(s.order);
              return (
                <li key={s.id}>
                  <span className="langkah-butir" aria-hidden="true">
                    {s.order}
                  </span>
                  <div>
                    {lanjut ? <p className="langkah-label">{lanjut.label}</p> : null}
                    <h2>{s.title}</h2>
                    <p>{s.content}</p>
                    {lanjut?.isi}
                  </div>
                </li>
              );
            })}
          </ol>
        </PanggungLangkah>
      ) : null}

      {sektor.length > 0 ? (
        <section id="dokumen" className="bagian bagian-muda" aria-labelledby="dokumen-judul">
          <DokumenProsedur
            aksi={getPathname({ href: "/prosedur", locale })}
            skala={{
              kecil: tk.raw("syaratSkala.kecil") as string[],
              menengah: tk.raw("syaratSkala.menengah") as string[],
              besar: tk.raw("syaratSkala.besar") as string[],
            }}
            awal={{
              sektor: sektor.find((s) => s.slug === sp.sektor)?.slug ?? sektor[0].slug,
              modal: MODAL.find((m) => m === sp.modal) ?? "kecil",
            }}
            sektor={sektor.map((s) => {
              const kunci = `syaratSektor.${s.slug as "energi"}` as const;
              return {
                slug: s.slug,
                nama: locale === "en" ? s.nameEn : s.nameId,
                ikon: s.icon,
                dokumen: tk.has(kunci) ? tk(kunci) : null,
                sesuai: {
                  kecil: teksSesuai(s.slug, "kecil"),
                  menengah: teksSesuai(s.slug, "menengah"),
                  besar: teksSesuai(s.slug, "besar"),
                },
              };
            })}
          />
        </section>
      ) : null}

      {faqs.length > 0 ? (
        <section className="bagian tanya" aria-labelledby="tanya">
          <div className="bagian-judul">
            <h2 id="tanya">{t("faq")}</h2>
            <Link className="tautan" href="/faq">
              {t("semuaFaq")}
            </Link>
          </div>
          <div>
            {faqs.map((f) => (
              <details key={f.id}>
                <summary>
                  {f.question}
                  <Plus aria-hidden />
                </summary>
                <p>{f.answer}</p>
              </details>
            ))}
          </div>
          <p className="ket-kecil">{t("catatan")}</p>
        </section>
      ) : null}

      <AjakanBiru
        judul={t("ajakan")}
        utama={{ href: "/inquiry", teks: t("tanya") }}
        kedua={{ href: "/lacak", teks: t("lacak") }}
      />
    </div>
  );
}
