import { getTranslations } from "next-intl/server";
import { PetaKabupaten } from "@/components/site/peta-kabupaten";
import { Link } from "@/i18n/navigation";
import { STATUS_INQUIRY } from "@/lib/data/beranda";
import { GarisKemajuan } from "./garis-kemajuan";

export async function AlurInquiry() {
  const t = await getTranslations("beranda.inquiry");
  return (
    <section className="alur" aria-labelledby="alur-title">
      <GarisKemajuan
        latar={<PetaKabupaten className="alur-peta" preserveAspectRatio="xMidYMid slice" />}
        kepala={
          <div className="bagian-judul">
            <h2 id="alur-title">{t("judul")}</h2>
            <Link href="/inquiry" className="tombol">
              {t("ajukan")}
            </Link>
          </div>
        }
        tahap={STATUS_INQUIRY.map((s) => ({ key: s, judul: t(s), ket: t(`${s}Ket`) }))}
        kaki={
          <Link href="/lacak" className="tautan">
            {t("lacak")}
          </Link>
        }
      />
    </section>
  );
}
