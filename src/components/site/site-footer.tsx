import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PetaIndonesia } from "./peta-indonesia";
import { SiteLogo } from "./site-logo";
import { TombolGerak } from "./tombol-gerak";

export async function SiteFooter() {
  const [t, tk, tn] = await Promise.all([
    getTranslations("footer"),
    getTranslations("kerangka.kaki"),
    getTranslations("nav"),
  ]);

  const jelajahi = [
    { href: "/potensi", label: tk("potensi") },
    { href: "/sektor", label: tk("sektor") },
    { href: "/peluang", label: tk("peluang") },
    { href: "/rekomendasi", label: tk("rekomendasi") },
    { href: "/bandingkan", label: tk("bandingkan") },
  ];
  const panduan = [
    { href: "/prosedur", label: tk("prosedur") },
    { href: "/edukasi", label: tk("edukasi") },
    { href: "/faq", label: tk("faq") },
    { href: "/inquiry", label: tk("inquiry") },
    { href: "/lacak", label: tk("lacak") },
  ];
  const informasi = [
    { href: "/tentang", label: tk("tentang") },
    { href: "/kebijakan-privasi", label: tk("privasi") },
    { href: "/syarat", label: tk("syarat") },
  ];

  const kolom = (judul: string, tautan: typeof jelajahi) => (
    <nav aria-label={judul}>
      <h2>{judul}</h2>
      <ul>
        {tautan.map((l) => (
          <li key={l.href}>
            <Link href={l.href}>{l.label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );

  return (
    <footer className="kaki">
      <PetaIndonesia className="kaki-peta" />
      <div className="kaki-kolom">
        <div>
          <SiteLogo label={tn("logoLabel")} />
          <p className="kaki-tagline">{tk("tagline")}</p>
          <p className="mt-2.5 max-w-[42ch]">{t("about")}</p>
          <p className="mt-4 font-semibold text-white">{t("government")}</p>
          <p className="text-[0.9375rem]">{t("agency")}</p>
        </div>

        {kolom(tk("jelajahi"), jelajahi)}
        {kolom(tk("panduan"), panduan)}

        <div>
          {kolom(tk("informasi"), informasi)}
          <address className="mt-2 text-[0.9375rem] not-italic">
            <p>
              <span className="sr-only">{t("addressLabel")}: </span>
              {t("address")}
            </p>
            <a href={`mailto:${t("email")}`}>
              <span className="sr-only">{t("emailLabel")}: </span>
              {t("email")}
            </a>
            <br />
            <a href={`tel:${t("phone").replaceAll("-", "")}`} className="tabular-nums">
              <span className="sr-only">{t("phoneLabel")}: </span>
              {t("phone")}
            </a>
          </address>
        </div>
      </div>

      <div className="kaki-akademik">
        <p>
          <b>{tk("akademik")}</b>
        </p>
        <p>{t("disclaimer")}</p>
        <p>{tk("batas")}</p>
        <p>{t("copyright", { year: new Date().getFullYear() })}</p>
        <TombolGerak matikan={tk("matikan")} nyalakan={tk("nyalakan")} />
      </div>
    </footer>
  );
}
