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
import {
  recommendAction,
  type HasilRekomendasi,
  type RecommendPilihan,
  type RecommendState,
} from "@/lib/actions/recommend";
import { cariKecamatan, KECAMATAN_PETA, PETA_VIEW_BOX } from "@/lib/peta/kecamatan";
import { kecocokan } from "@/lib/recommend/poin";
import { isi } from "@/lib/teks";
import { Timbul } from "./kecamatan-timbul";

type Opsi = { value: string; label: string };

/** Pilihan yang sama di /rekomendasi, dengan nama parameter halaman itu. */
function alamatLengkap({ sector, district, budget, priority }: RecommendPilihan) {
  const query = Object.entries({
    sektor: sector,
    kecamatan: district,
    modal: budget,
    prioritas: priority,
  }).filter((e): e is [string, string] => e[1] !== undefined);
  return { pathname: "/rekomendasi", query: Object.fromEntries(query) };
}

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
  const daftar = useRef<HTMLOListElement>(null);
  const posisiLamaRef = useRef<Posisi | null>(null);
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

  const kotak: Record<string, React.ReactNode> = {
    sektor: pilih("sector", t("sektor"), pilihan.sector, [
      { value: "all", label: t("sektorSemua") },
      ...sektor,
    ]),
    kecamatan: pilih("district", t("kecamatan"), pilihan.district, [
      { value: "all", label: t("kecamatanSemua") },
      ...kecamatan,
    ]),
    modal: pilih("budget", t("modal"), pilihan.budget, [
      { value: "all", label: t("modalSemua") },
      { value: "kecil", label: t("modalKecil") },
      { value: "menengah", label: t("modalMenengah") },
      { value: "besar", label: t("modalBesar") },
    ]),
    prioritas: pilih("priority", t("prioritas"), pilihan.priority, [
      { value: "all", label: t("prioritasSemua") },
      { value: "payback", label: t("prioritasPayback") },
      { value: "roi", label: t("prioritasRoi") },
      { value: "jobs", label: t("prioritasJobs") },
    ]),
  };

  return (
    <>
      <div className="rek-atas">
        <div>
          <form
            action={kirim}
            className="rek-kalimat"
            onChange={(e) => {
              const data = new FormData(e.currentTarget);
              posisiLamaRef.current = catatPosisi(daftar.current);
              startTransition(() => kirim(data));
            }}
            // Dengan JavaScript, perubahan sudah dikirim; Enter tidak perlu mengirim lagi.
            onSubmit={(e) => e.preventDefault()}
          >
            <input type="hidden" name="locale" value={locale} />
            {/* Ganjil = nama kotak pilihan, genap = teks di antaranya. */}
            {String(t.raw("kalimat"))
              .split(/<(\w+)><\/\1>/)
              .map((bagian, i) => (i % 2 ? kotak[bagian] : bagian))}
            <noscript>
              <button type="submit" className="tombol">
                {t("tampilkan")}
              </button>
            </noscript>
          </form>
          <p className="rek-catatan">{t("bobot")}</p>
          <p className="rek-catatan">{t("catatan")}</p>
        </div>
        <PetaHasil hasil={hasil} sorot={sorot} label={t("peta")} />
      </div>

      <p role="status" className="sr-only">
        {menunggu || state.status === "error" ? "" : isi(t.raw("status"), { n: hasil.length })}
      </p>
      {state.status === "error" ? (
        <p role="alert" className="bagian-kosong">
          {t("gagal")}
        </p>
      ) : hasil.length === 0 ? (
        <p className="bagian-kosong">{t("kosong")}</p>
      ) : (
        <DaftarHasil
          daftar={daftar}
          posisiLamaRef={posisiLamaRef}
          hasil={hasil}
          menunggu={menunggu}
          onSorot={setSorot}
        />
      )}
      <Link href={alamatLengkap(pilihan)} prefetch={false} className="tombol">
        {t("lengkap")}
      </Link>
    </>
  );
}

/** Skor besar; tanpa satu pun pilihan, estimasi ROI yang ditampilkan karena tidak ada skor. */
function Skor({ hasil: o }: { hasil: HasilRekomendasi }) {
  const t = useTranslations("beranda.rekomendasi");
  return (
    <p className="rek-skor">
      <b>{o.poin ? o.skor : o.roi}</b> <span>{o.poin ? t("dari100") : t("estimasiRoi")}</span>{" "}
      <strong>{o.poin ? t(`cocok.${kecocokan(o.skor)}`) : t("belumDinilai")}</strong>
    </p>
  );
}

function Poin({ poin }: { poin: NonNullable<HasilRekomendasi["poin"]> }) {
  const t = useTranslations("beranda.rekomendasi");
  return (
    <ul className="rek-poin" aria-label={t("rincian")}>
      {poin.map(({ kriteria, nilai }) => (
        <li key={kriteria} data-kosong={nilai ? undefined : ""}>
          <span>{t(`kriteria.${kriteria}`)}</span>{" "}
          <i
            aria-hidden
            data-penuh={nilai && nilai.poin === nilai.penuh ? "" : undefined}
            style={
              { "--p": nilai?.penuh ? nilai.poin / nilai.penuh : 0 } as React.CSSProperties
            }
          />
          <span>
            {nilai ? (
              <>
                <b>{nilai.poin}</b> {isi(t.raw("dariPenuh"), { penuh: nilai.penuh })}
              </>
            ) : (
              t("tidakDinilai")
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

type Posisi = Map<string, { x: number; y: number }>;

function catatPosisi(daftar: HTMLElement | null): Posisi {
  const posisi: Posisi = new Map();
  for (const el of daftar?.children ?? []) {
    if (el instanceof HTMLElement && el.dataset.id)
      posisi.set(el.dataset.id, { x: el.offsetLeft, y: el.offsetTop });
  }
  return posisi;
}

function DaftarHasil({
  daftar,
  posisiLamaRef,
  hasil,
  menunggu,
  onSorot,
}: {
  daftar: React.RefObject<HTMLOListElement | null>;
  /** Letak baris sebelum pilihan diubah; null sampai pengunjung mengubah sesuatu. */
  posisiLamaRef: React.RefObject<Posisi | null>;
  hasil: HasilRekomendasi[];
  menunggu: boolean;
  onSorot: (slug: string | null) => void;
}) {
  const t = useTranslations("beranda.rekomendasi");

  // Baris yang pindah peringkat digeser dari tempat lamanya (teknik FLIP).
  useLayoutEffect(() => {
    const lama = posisiLamaRef.current;
    if (!lama) return;
    const kini = catatPosisi(daftar.current);
    posisiLamaRef.current = kini;
    if (bacaGerak() === "mati") return;
    for (const el of daftar.current?.children ?? []) {
      const p = el instanceof HTMLElement && el.dataset.id && kini.get(el.dataset.id);
      if (!p) continue;
      const dulu = lama.get(el.dataset.id!);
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
  }, [hasil, daftar, posisiLamaRef]);

  return (
    <ol
      ref={daftar}
      className="rek-daftar"
      aria-label={t("hasil")}
      aria-busy={menunggu}
      onPointerLeave={() => onSorot(null)}
    >
      {hasil.map((o, i) => (
        <li key={o.id} data-id={o.id} onPointerEnter={() => onSorot(o.kecamatanSlug)}>
          <div>
            <h3>
              <span className="rek-nomor" aria-hidden>
                {i + 1}
              </span>
              <Link href={`/peluang/${o.slug}`}>{o.judul}</Link>
            </h3>
            <p className="rek-fakta">
              <b>{o.nilai}</b> <span>{o.kecamatan}</span>{" "}
              {o.poin ? <span>{isi(t.raw("faktaRoi"), { roi: o.roi })}</span> : null}{" "}
              <span>{isi(t.raw("faktaBalikModal"), { lama: o.balikModal })}</span>
            </p>
            {o.poin ? <Poin poin={o.poin} /> : null}
          </div>
          <Skor hasil={o} />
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
  hasil: HasilRekomendasi[];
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
  hasil.forEach(({ kecamatanSlug: slug }, i) => {
    perKecamatan.set(slug, [...(perKecamatan.get(slug) ?? []), i]);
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
                <g key={hasil[i].id} transform={`translate(${x} ${y})`}>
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
