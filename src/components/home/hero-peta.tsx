"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { bacaGerak, useGerak } from "@/components/site/gerak";
import { PetaKabupaten } from "@/components/site/peta-kabupaten";
import { SectorIcon } from "@/components/site/sector-icon";
import { Link } from "@/i18n/navigation";
import type { HasilCari } from "@/lib/beranda/cari";
import { PETA_BATAS } from "@/lib/peta/kecamatan";
import type { Mesin } from "./hero-mesin";

/** Bentuknya sama dengan satu hasil /api/cari, jadi keduanya bisa tampil di kartu. */
export type KartuHero = Omit<HasilCari["hasil"][number], "id" | "foto">;

/** Hasil pencarian yang sedang disorot di peta. */
export type Sorotan = Pick<HasilCari, "kecamatan" | "hasil"> | null;

const JEDA_KARTU_MS = 4200;
const JEDA_LANJUT_MS = 1400;
const JEDA_KLIK_MS = 6000;
/** Sama dengan batas .hero-peta-diam di beranda.css. */
const LAYAR_KECIL = "(width < 900px)";
/** Batas menunggu halaman tenang sebelum mesin tetap dimuat. */
const TUNGGU_TENANG_MS = 5000;

const [X0, Y0, X1, Y1] = PETA_BATAS;
const BINGKAI_PETA = [X0, Y0, X1 - X0, Y1 - Y0].join(" ");

/** Menunggu halaman selesai dimuat dan browser menganggur. */
function saatTenang(kerja: () => void): () => void {
  let batal = () => {};
  const mulai = () => {
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(kerja, { timeout: TUNGGU_TENANG_MS });
      batal = () => cancelIdleCallback(id);
    } else {
      const id = setTimeout(kerja, 300); // Safari
      batal = () => clearTimeout(id);
    }
  };
  if (document.readyState === "complete") mulai();
  else addEventListener("load", mulai, { once: true });
  return () => {
    removeEventListener("load", mulai);
    batal();
  };
}

const jepit = (v: number, a: number, b: number) => Math.max(a, Math.min(v, b));

type Pemandu = {
  tata: (hitungSisi?: boolean) => void;
  sorot: (s: Sorotan) => void;
  gerak: (nyala: boolean) => void;
  tahanKartu: (tahan: boolean) => void;
};

export function HeroPeta({
  tur,
  ikonSektor,
  sorotan,
  label,
}: {
  tur: KartuHero[];
  ikonSektor: Record<string, string>;
  sorotan: Sorotan;
  label: string;
}) {
  const gerak = useGerak();
  const wadah = useRef<HTMLDivElement>(null);
  const kanvas = useRef<HTMLCanvasElement>(null);
  const kartu = useRef<HTMLAnchorElement>(null);
  const garis = useRef<SVGPathElement>(null);
  const titik = useRef<SVGCircleElement>(null);
  const pemandu = useRef<Pemandu | null>(null);
  const sorotanKini = useRef<Sorotan>(null);
  const muatSekarang = useRef<(() => void) | null>(null);
  const [isi, setIsi] = useState<KartuHero | null>(null);
  const [tampil, setTampil] = useState(false);

  useEffect(() => {
    let batal = false;
    let lepas = () => {};
    const kecil = matchMedia(LAYAR_KECIL).matches;

    // Mesin dan garis pantai lengkap dimuat menyusul; judul dan form tidak menunggunya.
    let dimuat = false;
    const muat = () => {
      if (dimuat) return;
      dimuat = true;
      import("./hero-mesin")
        .then(async ({ buatMesin }) => {
          // Memasang mesin di tugas terpisah dari mengurai kodenya.
          await new Promise((lanjut) => setTimeout(lanjut));
          const cv = kanvas.current;
          if (batal || !cv) return;
          const hasil = pasang(cv, buatMesin);
          if (hasil) lepas = hasil;
        })
        .catch(() => {}); // tanpa mesin, pencarian tetap bekerja
    };
    // Layar kecil sudah menampilkan peta SVG dari server, jadi mesinnya menunggu halaman
    // tenang, kecuali pencarian perlu menyorot peta.
    muatSekarang.current = muat;
    let batalTunggu = () => {};
    if (kecil && !sorotanKini.current) batalTunggu = saatTenang(muat);
    else muat();

    function pasang(cv: HTMLCanvasElement, buatMesin: typeof import("./hero-mesin").buatMesin) {
      let kini: KartuHero | null = null; // kartu yang sedang/akan tampil
      let pernahTampil = false;
      let sisi: [kanan: boolean, bawah: boolean] = [true, false];
      let giliran = 0;
      let jamGanti: ReturnType<typeof setTimeout> | undefined;
      let jamTampil: ReturnType<typeof setTimeout> | undefined;
      let ditunjuk: string | null = null;
      let kartuDitahan = false;
      let sorotanAktif = false;

      const mesin: Mesin = buatMesin(cv, {
        gerak: bacaGerak() === "nyala",
        pembuka: !kecil,
        padaGambar: () => {
          // Kanvas sudah bergambar: SVG di belakangnya disembunyikan di bingkai yang sama.
          wadah.current?.setAttribute("data-mesin", "");
          tata();
        },
        padaSiap: () => queueMicrotask(berikutnya),
      });
      if (!mesin) return;
      const m = mesin;

      function tata(hitungSisi = false) {
        const el = kartu.current;
        const p = kini && m.posisi(kini.kecamatanSlug);
        if (!el || !p) return;
        const { W, H, hp } = m.ukuran();
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        if (hitungSisi) sisi = [p.x < W * 0.62, p.y <= H * 0.42];
        const x = jepit(hp ? p.x - w / 2 : sisi[0] ? p.x + 38 : p.x - 38 - w, 12, W - w - 12);
        const y = jepit(
          hp ? (p.y > H * 0.5 ? p.y - h - 34 : p.y + 30) : sisi[1] ? p.y + 30 : p.y - h - 30,
          hp ? 4 : -14,
          H - h - 6,
        );
        el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        const ux = jepit(p.x, x + 16, x + w - 16);
        const uy = p.y < y ? y : p.y > y + h ? y + h : p.y;
        garis.current?.setAttribute(
          "d",
          `M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${ux.toFixed(1)} ${uy.toFixed(1)}`,
        );
        titik.current?.setAttribute("cx", p.x.toFixed(1));
        titik.current?.setAttribute("cy", p.y.toFixed(1));
      }

      function tunjukkan(o: KartuHero | null) {
        kini = o;
        m.aturAktif(o?.kecamatanSlug ?? null);
        clearTimeout(jamTampil);
        setTampil(false);
        if (!o) return;
        const jeda = bacaGerak() === "mati" ? 0 : pernahTampil ? 260 : 60;
        jamTampil = setTimeout(() => {
          setIsi(o);
          setTampil(true);
          pernahTampil = true;
        }, jeda);
      }

      const ditahan = () => sorotanAktif || kartuDitahan || ditunjuk !== null;

      function berikutnya() {
        clearTimeout(jamGanti);
        if (ditahan() || !m.siap() || tur.length === 0) return;
        const nyala = bacaGerak() === "nyala";
        if (!nyala && kini) return; // diam di kartu yang sedang tampil
        tunjukkan(tur[giliran++ % tur.length]);
        if (nyala) jamGanti = setTimeout(tunggu, JEDA_KARTU_MS);
      }

      function tunggu() {
        const r = cv.getBoundingClientRect();
        if (document.hidden || r.bottom < 0) jamGanti = setTimeout(tunggu, 1500);
        else berikutnya();
      }

      function lanjutkan(jeda: number) {
        clearTimeout(jamGanti);
        if (bacaGerak() === "nyala") jamGanti = setTimeout(berikutnya, jeda);
      }

      const diTitik = (e: PointerEvent | MouseEvent) => {
        const r = cv.getBoundingClientRect();
        return m.kena(e.clientX - r.left, e.clientY - r.top);
      };
      const turDi = (slug: string) => tur.find((o) => o.kecamatanSlug === slug) ?? null;

      const gerakMouse = (e: PointerEvent) => {
        if (e.pointerType !== "mouse" || !m.siap() || sorotanAktif) return;
        const slug = diTitik(e);
        if (slug === ditunjuk) return;
        ditunjuk = slug;
        cv.style.cursor = slug ? "pointer" : "";
        m.aturDitunjuk(slug);
        clearTimeout(jamGanti);
        if (slug) tunjukkan(turDi(slug));
        else lanjutkan(JEDA_LANJUT_MS);
      };
      const tinggalkan = () => {
        if (ditunjuk === null) return;
        ditunjuk = null;
        m.aturDitunjuk(null);
        lanjutkan(JEDA_LANJUT_MS);
      };
      const klik = (e: MouseEvent) => {
        if (!m.siap() || sorotanAktif) return;
        const slug = diTitik(e);
        const o = slug && turDi(slug);
        if (!o) return;
        if (o !== kini) tunjukkan(o);
        lanjutkan(JEDA_KLIK_MS);
      };
      cv.addEventListener("pointermove", gerakMouse);
      cv.addEventListener("pointerleave", tinggalkan);
      cv.addEventListener("click", klik);

      pemandu.current = {
        tata,
        sorot(s) {
          clearTimeout(jamGanti);
          sorotanAktif = s !== null;
          ditunjuk = null;
          m.aturDitunjuk(null);
          m.aturCocok(s?.kecamatan ?? null);
          if (s) tunjukkan(s.hasil.find((o) => m.posisi(o.kecamatanSlug)) ?? null);
          else {
            if (bacaGerak() === "mati") tunjukkan(null);
            berikutnya();
          }
        },
        gerak(nyala) {
          m.aturGerak(nyala);
          clearTimeout(jamGanti);
          if (nyala) lanjutkan(JEDA_LANJUT_MS);
        },
        tahanKartu(tahan) {
          kartuDitahan = tahan;
          if (tahan) clearTimeout(jamGanti);
          else lanjutkan(JEDA_LANJUT_MS);
        },
      };
      if (sorotanKini.current) pemandu.current.sorot(sorotanKini.current);

      return () => {
        clearTimeout(jamGanti);
        clearTimeout(jamTampil);
        cv.removeEventListener("pointermove", gerakMouse);
        cv.removeEventListener("pointerleave", tinggalkan);
        cv.removeEventListener("click", klik);
        pemandu.current = null;
        m.hancur();
      };
    }

    return () => {
      batal = true;
      muatSekarang.current = null;
      batalTunggu();
      lepas();
    };
  }, [tur]);

  useEffect(() => {
    if (sorotanKini.current === sorotan) return;
    sorotanKini.current = sorotan;
    if (sorotan) muatSekarang.current?.();
    pemandu.current?.sorot(sorotan);
  }, [sorotan]);

  useEffect(() => {
    pemandu.current?.gerak(gerak === "nyala");
  }, [gerak]);

  // Ukuran kartu berubah bersama isinya: tentukan lagi sisi dan posisinya.
  useLayoutEffect(() => {
    if (isi) pemandu.current?.tata(true);
  }, [isi]);

  const status = tampil ? "" : undefined;
  return (
    <div ref={wadah} className="hero-peta">
      <PetaKabupaten className="hero-peta-diam" viewBox={BINGKAI_PETA} />
      <canvas ref={kanvas} role="img" aria-label={label} />
      <svg className="hero-garis" data-tampil={status} aria-hidden="true">
        <path ref={garis} />
        <circle ref={titik} r="5" />
      </svg>
      {isi ? (
        <Link
          ref={kartu}
          href={`/peluang/${isi.slug}`}
          className="hero-kartu"
          data-tampil={status}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") pemandu.current?.tahanKartu(true);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse" && document.activeElement !== e.currentTarget)
              pemandu.current?.tahanKartu(false);
          }}
          onFocus={() => pemandu.current?.tahanKartu(true)}
          onBlur={() => pemandu.current?.tahanKartu(false)}
        >
          <span className="hero-kartu-sektor">
            <SectorIcon name={ikonSektor[isi.sektorSlug]} />
            {isi.sektor}
          </span>
          <b>{isi.judul}</b>
          <span>{isi.kecamatan}</span>
          <strong>{isi.nilai}</strong>
        </Link>
      ) : null}
    </div>
  );
}
