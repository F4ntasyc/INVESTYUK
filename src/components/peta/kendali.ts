import { hitungBidang, type Bidang } from "@/lib/peta/bidang";

/** Di atas ukuran ini (satuan peta) label saling bertabrakan, jadi disembunyikan. */
const HURUF_MAKS = 46;
const HURUF_RINGKAS = 25;
/** Di bawah skala ini (px per satuan peta) pin diganti angka per kecamatan. */
const SKALA_PIN = 0.42;
/** Waktu susut jarak ke tujuan, ms. */
const REDAM = 215;

export type Kendali = {
  tuju(fokus: readonly string[] | null): void;
  /** false = perpindahan berikutnya langsung ke tujuan. */
  gerak(nyala: boolean): void;
  hancur(): void;
};

/**
 * Menggeser dan memperbesar bidang pandang peta. Nilainya ditulis ke wadah sebagai --x0, --y0,
 * dan --k (px per satuan peta) supaya pin HTML mengikuti lewat CSS. Putaran bingkai hanya
 * berjalan selama bidang pandangnya masih bergerak.
 */
export function buatKendali(
  wadah: HTMLElement,
  svg: SVGSVGElement,
  saatPindah: () => void,
): Kendali {
  let fokus: readonly string[] | null = null;
  let boleh = false;
  let bingkai = 0;
  let lalu = 0;
  const sempit = () => window.innerWidth < 900;
  const hitung = () => hitungBidang(fokus, wadah.clientWidth, wadah.clientHeight, sempit());
  let tujuan: Bidang = hitung();
  let kini: Bidang = tujuan;

  const tulis = () => {
    const k = wadah.clientWidth / kini[2];
    svg.setAttribute("viewBox", kini.map((v) => v.toFixed(1)).join(" "));
    wadah.style.setProperty("--x0", kini[0].toFixed(1));
    wadah.style.setProperty("--y0", kini[1].toFixed(1));
    wadah.style.setProperty("--k", k.toFixed(4));
    wadah.toggleAttribute("data-jumlah", k < SKALA_PIN);
    wadah.toggleAttribute("data-dekat", kini[2] < 1250 && k > 0.6);
    saatPindah();
  };

  const langkah = (waktu: number) => {
    const bagian = 1 - Math.exp(-Math.min(waktu - lalu, 64) / REDAM);
    lalu = waktu;
    const sampai = kini.every((v, i) => Math.abs(v - tujuan[i]) < 0.4);
    kini = sampai ? tujuan : (kini.map((v, i) => v + (tujuan[i] - v) * bagian) as unknown as Bidang);
    tulis();
    bingkai = sampai ? 0 : requestAnimationFrame(langkah);
  };

  const atur = (langsung: boolean) => {
    tujuan = hitung();
    const huruf = ((sempit() ? 13 : 14.5) * tujuan[2]) / Math.max(wadah.clientWidth, 1);
    wadah.style.setProperty("--huruf", `${Math.min(huruf, HURUF_MAKS).toFixed(1)}px`);
    wadah.toggleAttribute("data-tanpa-label", huruf > HURUF_MAKS);
    wadah.toggleAttribute("data-ringkas", huruf > HURUF_RINGKAS);
    if (langsung || !boleh) {
      cancelAnimationFrame(bingkai);
      bingkai = 0;
      kini = tujuan;
      tulis();
    } else if (!bingkai) {
      lalu = performance.now();
      bingkai = requestAnimationFrame(langkah);
    }
  };

  atur(true);
  wadah.setAttribute("data-siap", "");
  let ukuran = `${wadah.clientWidth}x${wadah.clientHeight}`;
  const pengamat = new ResizeObserver(() => {
    const baru = `${wadah.clientWidth}x${wadah.clientHeight}`;
    if (baru === ukuran) return;
    ukuran = baru;
    atur(true);
  });
  pengamat.observe(wadah);

  return {
    tuju(baru) {
      fokus = baru;
      atur(false);
    },
    gerak(nyala) {
      boleh = nyala;
      if (!nyala && bingkai) atur(true);
    },
    hancur() {
      cancelAnimationFrame(bingkai);
      pengamat.disconnect();
    },
  };
}
