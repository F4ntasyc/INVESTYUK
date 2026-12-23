"use client";

import { useLocale, useTranslations } from "next-intl";
import {
  startTransition,
  useActionState,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { bacaGerak, useGerak } from "@/components/site/gerak";
import { Link } from "@/i18n/navigation";
import { recommendAction, type RecommendState } from "@/lib/actions/recommend";
import { cariKecamatan, KECAMATAN_PETA, PETA_VIEW_BOX } from "@/lib/peta/kecamatan";
import type { KriteriaSkor } from "@/lib/recommend/score";
import { Timbul } from "./kecamatan-timbul";

type Opsi = { value: string; label: string };
type Hasil = Extract<RecommendState, { status: "ok" }>["items"];

const URUTAN: KriteriaSkor[] = ["sektor", "modal", "lokasi", "prioritas"];
const KETERANGAN = Object.fromEntries(
  URUTAN.map((k) => {
    const Label = (isi: React.ReactNode) => (
      <span key={k} className="bobot" data-kriteria={k}>
        {isi}
      </span>
    );
    return [k, Label];
  }),
);
/** Digambar dari utara ke selatan. */
const SUSUNAN = [...KECAMATAN_PETA].sort((a, b) => a.kotak[3] - b.kotak[3]);

export function RekomendasiInteraktif({
  sektor,
  kecamatan,
  awal,
}: {
  sektor: Opsi[];
  kecamatan: Opsi[];
  awal: RecommendState;
}) {
  const t = useTranslations("beranda.rekomendasi");
  const locale = useLocale();
  const [state, kirim, menunggu] = useActionState(recommendAction, awal);
  const [sorot, setSorot] = useState<string | null>(null);
  const hasil = state.status === "ok" ? state.items : [];
  const { pilihan } = state;

  const pilih = (nama: string, label: string, nilai: string | undefined, opsi: Opsi[]) => (
    <select key={nama} name={nama} aria-label={label} defaultValue={nilai ?? "all"}>
      {opsi.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );

  return (
    <>
      <div className="rek-atas">
        <div>
          <form
            action={kirim}
            className="rek-kalimat"
            onChange={(e) => {
              const data = new FormData(e.currentTarget);
              startTransition(() => kirim(data));
            }}
            // Dengan JavaScript, perubahan sudah dikirim; Enter tidak perlu mengirim lagi.
            onSubmit={(e) => e.preventDefault()}
          >
            <input type="hidden" name="locale" value={locale} />
            {t.rich("kalimat", {
              sektor: () =>
                pilih("sector", t("sektor"), pilihan.sector, [
                  { value: "all", label: t("sektorSemua") },
                  ...sektor,
                ]),
              kecamatan: () =>
                pilih("district", t("kecamatan"), pilihan.district, [
                  { value: "all", label: t("kecamatanSemua") },
                  ...kecamatan,
                ]),
              modal: () =>
                pilih("budget", t("modal"), pilihan.budget, [
                  { value: "kecil", label: t("modalKecil") },
                  { value: "menengah", label: t("modalMenengah") },
                  { value: "besar", label: t("modalBesar") },
                ]),
              prioritas: () =>
                pilih("priority", t("prioritas"), pilihan.priority, [
                  { value: "payback", label: t("prioritasPayback") },
                  { value: "roi", label: t("prioritasRoi") },
                  { value: "jobs", label: t("prioritasJobs") },
                ]),
            })}
            <noscript>
              <button type="submit" className="tombol">
                {t("tampilkan")}
              </button>
            </noscript>
          </form>
          <p className="rek-catatan">{t.rich("bobot", KETERANGAN)}</p>
          <p className="rek-catatan">{t("catatan")}</p>
        </div>
        <PetaHasil hasil={hasil} sorot={sorot} label={t("peta")} />
      </div>

      <p role="status" className="sr-only">
        {menunggu || state.status === "error" ? "" : t("status", { n: hasil.length })}
      </p>
      {state.status === "error" ? (
        <p role="alert" className="bagian-kosong">
          {t("gagal")}
        </p>
      ) : hasil.length === 0 ? (
        <p className="bagian-kosong">{t("kosong")}</p>
      ) : (
        <DaftarHasil hasil={hasil} menunggu={menunggu} onSorot={setSorot} />
      )}
    </>
  );
}

function DaftarHasil({
  hasil,
  menunggu,
  onSorot,
}: {
  hasil: Hasil;
  menunggu: boolean;
  onSorot: (slug: string | null) => void;
}) {
  const t = useTranslations("beranda.rekomendasi");
  const daftar = useRef<HTMLOListElement>(null);
  const posisiLama = useRef<Map<string, { x: number; y: number }> | null>(null);

  // Baris yang pindah peringkat digeser dari tempat lamanya (teknik FLIP).
  useLayoutEffect(() => {
    const lama = posisiLama.current;
    const kini = new Map<string, { x: number; y: number }>();
    for (const el of daftar.current?.children ?? []) {
      if (!(el instanceof HTMLElement) || !el.dataset.id) continue;
      const p = { x: el.offsetLeft, y: el.offsetTop };
      kini.set(el.dataset.id, p);
      if (!lama || bacaGerak() === "mati") continue;
      const dulu = lama.get(el.dataset.id);
      if (!dulu) {
        el.animate([{ opacity: 0, transform: "scale(.9)" }, { opacity: 1, transform: "none" }], {
          duration: 420,
          easing: "ease-out",
        });
      } else if (dulu.x !== p.x || dulu.y !== p.y) {
        el.animate(
          [
            { transform: `translate(${dulu.x - p.x}px, ${dulu.y - p.y}px)` },
            { transform: "none" },
          ],
          { duration: 620, easing: "cubic-bezier(.2,.8,.2,1)" },
        );
      }
    }
    posisiLama.current = kini;
  }, [hasil]);

  return (
    <ol
      ref={daftar}
      className="rek-daftar"
      aria-label={t("hasil")}
      aria-busy={menunggu}
      onPointerLeave={() => onSorot(null)}
    >
      {hasil.map(({ card: o, reason, scorePercent, rincian }, i) => (
        <li key={o.id} data-id={o.id} onPointerEnter={() => onSorot(o.districtSlug)}>
          <span className="rek-nomor" aria-hidden>
            {i + 1}
          </span>
          <div>
            <h3>
              <Link href={`/peluang/${o.slug}`}>{o.title}</Link>
            </h3>
            <p>
              {reason}. {t("tempat", { kecamatan: o.districtName, nilai: o.value })}.
            </p>
            <div className="rek-batang" aria-hidden>
              {URUTAN.map((k) => {
                const nilai = rincian.find((r) => r.kriteria === k)?.nilai ?? 0;
                return <i key={k} data-kriteria={k} style={{ width: `${nilai * 100}%` }} />;
              })}
            </div>
          </div>
          <span className="rek-persen">
            <span className="sr-only">{t("skor", { n: scorePercent })}</span>
            <span aria-hidden>{scorePercent}%</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function PetaHasil({
  hasil,
  sorot,
  label,
}: {
  hasil: Hasil;
  sorot: string | null;
  label: string;
}) {
  const peta = useRef<SVGSVGElement>(null);
  const gerak = useGerak();
  const [sampai, setSampai] = useState(false);
  // Kecamatan hasil terangkat saat petanya pertama kali terlihat.
  const tampil = sampai || gerak === "mati";

  useEffect(() => {
    if (!peta.current) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setSampai(true);
        io.disconnect();
      },
      { threshold: 0.35 },
    );
    io.observe(peta.current);
    return () => io.disconnect();
  }, []);

  const perKecamatan = new Map<string, number[]>();
  hasil.forEach(({ card }, i) => {
    perKecamatan.set(card.districtSlug, [...(perKecamatan.get(card.districtSlug) ?? []), i]);
  });

  return (
    <svg ref={peta} className="rek-peta" viewBox={PETA_VIEW_BOX} role="img" aria-label={label}>
      {SUSUNAN.map(({ slug }) => {
        const urutan = perKecamatan.get(slug)?.[0];
        return (
          <g
            key={slug}
            className="timbul"
            data-kena={tampil && urutan !== undefined ? "" : undefined}
            data-sorot={slug === sorot ? "" : undefined}
            style={{ "--tunda": `${(urutan ?? 0) * 90}ms` } as React.CSSProperties}
          >
            <Timbul slug={slug} />
          </g>
        );
      })}
      {tampil
        ? [...perKecamatan].map(([slug, nomor]) => {
            const k = cariKecamatan(slug);
            if (!k) return null;
            // Paling banyak tiga nomor per baris, dipusatkan di titik tengah kecamatan.
            return nomor.map((i, n) => {
              const isiBaris = Math.min(3, nomor.length - Math.floor(n / 3) * 3);
              const x = k.tengah[0] + ((n % 3) - (isiBaris - 1) / 2) * 62;
              const y = k.tengah[1] - 24 + Math.floor(n / 3) * 62;
              return (
                <g key={hasil[i].card.id} transform={`translate(${x} ${y})`}>
                  <g
                    className="rek-tanda"
                    style={{ "--tunda": `${i * 90 + 200}ms` } as React.CSSProperties}
                  >
                    <circle r="27" />
                    <text y="10">{i + 1}</text>
                  </g>
                </g>
              );
            });
          })
        : null}
    </svg>
  );
}
