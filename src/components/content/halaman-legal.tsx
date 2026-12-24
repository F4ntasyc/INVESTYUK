import { CircleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { DaftarIsi } from "./daftar-isi";

/** Kebijakan privasi dan syarat penggunaan: daftar isi menempel, kotak "Draf", lalu isinya. */
export function HalamanLegal({
  judul,
  pengantar,
  bagian,
  tambahan,
  children,
}: {
  judul: string;
  pengantar: string;
  bagian: { id: string; judul: string; isi: string }[];
  /** Bagian lain di `children` yang ikut ditulis di daftar isi. */
  tambahan?: { id: string; teks: string };
  children: React.ReactNode;
}) {
  const t = useTranslations("legal");
  return (
    <div className="halaman">
      <header className="baca-kepala">
        <h1>{judul}</h1>
        <p className="pengantar">{pengantar}</p>
        <p className="baca-info">{t("updatedAt")}</p>
      </header>
      <div className="baca">
        <DaftarIsi
          judul={t("toc")}
          isi={[
            ...bagian.map((b) => ({ id: b.id, teks: b.judul })),
            ...(tambahan ? [tambahan] : []),
          ]}
        />
        <div className="baca-isi legal">
          <div className="legal-draf">
            <CircleAlert aria-hidden />
            <p>
              <b>{t("draftBadge")}</b> {t("draftNotice")}
            </p>
          </div>
          {bagian.map((b) => (
            <section key={b.id} aria-labelledby={b.id}>
              <h2 id={b.id}>{b.judul}</h2>
              <p>{b.isi}</p>
            </section>
          ))}
          {children}
        </div>
      </div>
    </div>
  );
}
