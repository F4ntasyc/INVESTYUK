import Image from "next/image";
import { useTranslations } from "next-intl";
import { isSvg } from "@/components/site/container";
import { AngkaBesar } from "@/components/site/angka-besar";
import type { RupiahPendek } from "@/lib/format";

/** Foto, nama, dan nilai peluang di samping form inquiry dan hasil pelacakan. */
export function RingkasanPeluang({
  judul,
  foto,
  alt,
  nilai,
}: {
  judul: React.ReactNode;
  foto: string;
  alt: string;
  nilai: RupiahPendek;
}) {
  const t = useTranslations("jelajah.umum");
  return (
    <>
      <div className="iq-foto">
        <Image
          src={foto}
          alt={alt}
          fill
          sizes="(width >= 900px) 30vw, 90vw"
          unoptimized={isSvg(foto)}
        />
      </div>
      <p className="iq-judul">{judul}</p>
      <p className="iq-nilai">
        <span className="sr-only">{t("nilai")}: </span>
        <AngkaBesar nilai={nilai} langsung />
      </p>
    </>
  );
}
