import { getLocale, getTranslations } from "next-intl/server";
import { KartuPeluang, KeteranganFoto } from "@/components/site/kartu-peluang";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { aman, getPeluangPilihan, getStatusSimpan } from "@/lib/data/beranda";

const JUMLAH = 4;
/** Mengikuti kolom .pilihan di beranda.css. */
const LEBAR_FOTO = "(max-width: 600px) 72vw, (max-width: 1180px) 45vw, 22vw";

export async function PeluangPilihan() {
  const t = await getTranslations("beranda.pilihan");
  const locale = (await getLocale()) as Locale;
  const peluang = (await aman("peluang pilihan", getPeluangPilihan(locale, JUMLAH))) ?? [];
  const status = await aman("status simpan", getStatusSimpan(peluang.map((o) => o.id)));

  return (
    <section className="bagian bagian-pilihan" aria-labelledby="pilihan-title">
      <div className="bagian-judul">
        <h2 id="pilihan-title">{t("judul")}</h2>
        <Link href="/peluang" className="tautan">
          {t("semua")}
        </Link>
      </div>
      {peluang.length > 0 ? (
        <>
          <ul className="pilihan">
            {peluang.map((o) => (
              <li key={o.id}>
                <KartuPeluang
                  peluang={o}
                  sizes={LEBAR_FOTO}
                  masuk={status?.masuk ?? false}
                  tersimpan={status?.tersimpan.has(o.id) ?? false}
                />
              </li>
            ))}
          </ul>
          <KeteranganFoto />
        </>
      ) : (
        <p className="bagian-kosong">{t("kosong")}</p>
      )}
    </section>
  );
}
