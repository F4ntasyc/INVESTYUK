"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useBolehGerak } from "@/components/home/pakai-terlihat";
import { PetaHidup } from "@/components/peta/peta-hidup";
import { AngkaBesar } from "@/components/site/angka-besar";
import { bacaGerak } from "@/components/site/gerak";
import { SectorIcon } from "@/components/site/sector-icon";
import { Link, useRouter } from "@/i18n/navigation";
import type { RupiahPendek } from "@/lib/format";

export type SektorPanggung = {
  slug: string;
  nama: string;
  ikon: string | null;
  nilai: string;
  total: RupiahPendek;
  fakta: { nama: string; nilai: string }[];
  kecamatan: { slug: string; nama: string; jumlah: number; teks: string }[];
};

/**
 * Pilih sektor di kiri, kecamatannya terangkat di peta. Berganti sendiri tiap 5 detik lewat
 * animasi garis di tombol aktif: CSS menjedanya saat ditunjuk, difokus, atau di luar layar, dan
 * pilihan pengunjung menghentikannya seterusnya.
 */
export function PanggungSektor({
  sektor,
  labelPeta,
  children,
}: {
  sektor: SektorPanggung[];
  labelPeta: string;
  /** Judul dan pengantar halaman. */
  children: React.ReactNode;
}) {
  const t = useTranslations("jelajah.sektor");
  const router = useRouter();
  const wadahRef = useRef<HTMLElement>(null);
  const daftarRef = useRef<HTMLDivElement>(null);
  const boleh = useBolehGerak(wadahRef, 0.35);
  const [ke, setKe] = useState(0);
  const [otomatis, setOtomatis] = useState(true);
  const [sorot, setSorot] = useState<string | null>(null);
  const s = sektor[ke];
  const slugs = s.kecamatan.map((k) => k.slug);

  // Di HP tombolnya sebaris yang bisa digeser: bawa yang aktif ke tengah.
  useEffect(() => {
    const d = daftarRef.current;
    const b = d?.children[ke] as HTMLElement | undefined;
    if (!d || !b || d.scrollWidth <= d.clientWidth) return;
    d.scrollTo({
      left: b.offsetLeft - (d.clientWidth - b.offsetWidth) / 2,
      behavior: bacaGerak() === "mati" ? "instant" : "smooth",
    });
  }, [ke]);

  return (
    <section ref={wadahRef} className="panggung-sektor" data-jeda={boleh ? undefined : ""}>
      <div className="sektor-kiri">
        {children}
        <div ref={daftarRef} className="sektor-tombol" role="group" aria-label={t("pilih")}>
          {sektor.map((x, i) => (
            <button
              key={x.slug}
              type="button"
              aria-pressed={i === ke}
              onClick={() => {
                setOtomatis(false);
                setKe(i);
              }}
            >
              <SectorIcon name={x.ikon} />
              <span>{x.nama}</span>
              <b>{x.nilai}</b>
              {otomatis && i === ke ? (
                <i aria-hidden="true" onAnimationEnd={() => setKe((ke + 1) % sektor.length)} />
              ) : null}
            </button>
          ))}
        </div>
      </div>
      <div className="sektor-peta">
        <PetaHidup
          label={labelPeta}
          nyala={slugs}
          sorot={sorot && slugs.includes(sorot) ? sorot : null}
          keterangan={Object.fromEntries(s.kecamatan.map((k) => [k.slug, k.teks]))}
          onSorot={setSorot}
          onPilih={(slug) => {
            if (slugs.includes(slug)) router.push(`/sektor/${s.slug}`);
          }}
        />
      </div>
      <div key={s.slug} className="sektor-info" aria-live={otomatis ? "off" : "polite"}>
        <div>
          <h2>
            {t("totalSektor")} <span>{s.nama}</span>
          </h2>
          <AngkaBesar nilai={s.total} langsung />
        </div>
        <dl className="fakta">
          {s.fakta.map((f) => (
            <div key={f.nama}>
              <dt>{f.nama}</dt>
              <dd>{f.nilai}</dd>
            </div>
          ))}
        </dl>
        <Link className="tombol" href={`/sektor/${s.slug}`}>
          {t("lihat")}
          <span className="sr-only"> {s.nama}</span>
        </Link>
        {s.kecamatan.length > 0 ? (
          <p className="sektor-kecamatan">
            <span className="sr-only">{t("kecamatan")} </span>
            {s.kecamatan.map((k) => (
              <span key={k.slug}>
                {k.nama} <b>{k.jumlah}</b>
              </span>
            ))}
          </p>
        ) : null}
      </div>
    </section>
  );
}
