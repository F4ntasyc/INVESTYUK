// Mesin peta hero di kanvas, dimuat menyusul lewat import().
//   0-1,9 dtk : gelombang dari timur ke barat mengangkat dan mewarnai tiap kecamatan
//               (dilewati bila `pembuka` false: peta langsung tampil jadi)
//   lalu      : jeda, satu gelombang menyapu, jeda lagi, dan seterusnya
// Bila tidak ada yang berubah, putaran berhenti dan kanvas tidak digambar ulang.
import { KECAMATAN_PETA, PETA_BATAS } from "@/lib/peta/kecamatan";
import { POLIGON } from "./peta-poligon";

const LAMA_PEMBUKA = 1.9;
const LAMA_SAPUAN = 2.5;
/** Jeda tenang antargelombang (detik); ubah angka ini untuk mengatur jaraknya. */
const JEDA_GELOMBANG = 6;
const PUTARAN = LAMA_SAPUAN + JEDA_GELOMBANG;
// Titik awal (timur) dan akhir (barat) gelombang dalam satuan peta.
const TIMUR = 1720;
const BARAT = -30;
const LEBAR_PEMBUKA = 205;
const LEBAR_SAPUAN = 215;
/** Setelah sekian bingkai tanpa perubahan, putaran berhenti sampai dibangunkan. */
const BINGKAI_DIAM = 6;
/** Di bawah lebar ini (px): tanpa nama kecamatan, dan kamera bergeser. */
const LEBAR_HP = 900;

/** Jeda sebelum meminta bingkai berikutnya di layar sentuh. */
const JEDA_SENTUH_MS = 14;
/** Pra-render berhenti sejenak tiap sekian milidetik supaya halaman tetap menanggapi. */
const JATAH_MS = 5;

type Opsi = {
  gerak: boolean;
  /** Mainkan gelombang pembuka. */
  pembuka: boolean;
  /** Dipanggil tiap kali tata letak atau gambar berubah. */
  padaGambar: () => void;
  /** Gelombang pembuka selesai. */
  padaSiap: () => void;
};

export type Mesin = ReturnType<typeof buatMesin>;

const napas = () => new Promise<void>((lanjut) => setTimeout(lanjut));
const jepit = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const campur = (a: number, b: number, u: number) => a + (b - a) * u;
const halus = (u: number) => u * u * (3 - 2 * u);

const [X0, Y0, X1, Y1] = PETA_BATAS;
const TENGAH_X = (X0 + X1) / 2;

/** Ukuran dan skala; dipasang bersamaan dengan gambarnya. */
type Bidang = typeof bidangKosong;
const bidangKosong = {
  W: 0,
  H: 0,
  /** Piksel kanvas per px CSS. */
  d: 1,
  /** px CSS per satuan peta. */
  s: 1,
  tx: 0,
  ty: 0,
  hp: false,
  geserMaks: 0,
};

export function buatMesin(kanvas: HTMLCanvasElement, opsi: Opsi) {
  const c = kanvas.getContext("2d");
  if (!c) return null;

  const gaya = getComputedStyle(kanvas);
  const warna = (nama: string) => gaya.getPropertyValue(nama).trim();
  const PUCAT = warna("--tint-blue-mid");
  const BIRU = warna("--blue");
  const SISI = warna("--blue-deep");
  const PUNCAK = warna("--blue-light");

  // Digambar dari utara ke selatan supaya yang terangkat menutupi yang di belakangnya.
  const daftar = KECAMATAN_PETA.map((k) => ({
    slug: k.slug,
    nama: k.nama,
    tengah: k.tengah,
    kotak: k.kotak,
    cx: (k.kotak[0] + k.kotak[2]) / 2,
    jalur: null as Path2D | null, // diurai saat pra-render pertama, dicicil
    // Keadaan animasi:
    angkat: 0,
    rona: opsi.gerak && opsi.pembuka ? 0 : 1,
    puncak: 0,
    redup: 0,
    namaHilang: 0,
  })).sort((a, b) => a.kotak[1] + a.kotak[3] - b.kotak[1] - b.kotak[3]);
  const cari = (slug: string | null) => daftar.find((k) => k.slug === slug);

  type Gambar = {
    x: number;
    y: number;
    atas: HTMLCanvasElement;
    sisi: HTMLCanvasElement;
    terang: HTMLCanvasElement;
    pucat: HTMLCanvasElement;
    nama: HTMLCanvasElement | null;
  };

  const layarSentuh = matchMedia("(pointer: coarse)").matches;
  let maksDpr = layarSentuh && (navigator.hardwareConcurrency || 4) <= 4 ? 1.5 : 2;

  let gerak = opsi.gerak;
  let { W, H, d, s, tx, ty, hp, geserMaks } = bidangKosong;
  let kamera = 0;
  let nomorTata = 0;
  let gambar: Gambar[] = [];
  let dasar: HTMLCanvasElement | null = null;

  let t = opsi.pembuka ? 0 : LAMA_PEMBUKA + 0.5; // waktu berjalan; berhenti selama kanvas tidak terlihat
  let sebelum: number | null = null;
  let kunci = "";
  let siap = false;
  let bingkai = 0;
  let diam = 0; // bingkai berturut-turut tanpa perubahan
  let jamBangun: ReturnType<typeof setTimeout> | undefined;
  let tidurSejak: number | null = null;
  let terlihat = true;
  let mati = false;
  let bebanMs = 0;
  let nBeban = 0;

  let aktif: string | null = null; // kecamatan yang ditunjuk kartu
  let ditunjuk: string | null = null; // kecamatan di bawah mouse
  let cocok: Set<string> | null = null; // hasil pencarian

  function kanvasBaru(w: number, h: number) {
    const el = document.createElement("canvas");
    el.width = Math.max(1, Math.ceil(w));
    el.height = Math.max(1, Math.ceil(h));
    return [el, el.getContext("2d")!] as const;
  }

  function buatNama(nama: string, d: number, s: number) {
    const huruf = jepit(18 * s, 13, 22) * d;
    const [kata, ...sisa] = nama.split(" ");
    const baris = sisa.length ? [kata, sisa.join(" ")] : [kata];
    const jarak = huruf * 1.17;
    const [el, g] = kanvasBaru(huruf * 8, jarak * baris.length + huruf);
    g.font = `600 ${huruf}px ${gaya.fontFamily}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    g.lineWidth = huruf * 0.24;
    g.strokeStyle = SISI;
    g.fillStyle = "#fff";
    baris.forEach((b, i) => {
      const by = el.height / 2 + (i - (baris.length - 1) / 2) * jarak;
      g.strokeText(b, el.width / 2, by);
      g.fillText(b, el.width / 2, by);
    });
    return el;
  }

  /**
   * Tiap kecamatan digambar sekali ke gambar kecil, lalu tinggal ditempel tiap bingkai.
   * Dicicil dalam tugas-tugas pendek; null bila sudah digantikan tata letak yang lebih baru.
   */
  async function praRender(b: Bidang, nomor: number) {
    const k = b.d * b.s;
    const tepi = 3;
    let mulai = performance.now();
    const cicil = async () => {
      if (performance.now() - mulai < JATAH_MS) return;
      await napas();
      mulai = performance.now();
    };

    const hasil: Gambar[] = [];
    for (const p of daftar) {
      const jalur = (p.jalur ??= new Path2D(POLIGON[p.slug]));
      await cicil();
      const x = Math.floor(p.kotak[0] * k) - tepi;
      const y = Math.floor(p.kotak[1] * k) - tepi;
      const w = (p.kotak[2] - p.kotak[0]) * k + tepi * 2 + 1;
      const h = (p.kotak[3] - p.kotak[1]) * k + tepi * 2 + 1;
      const buat = (isi: string, garis: boolean) => {
        const [el, g] = kanvasBaru(w, h);
        g.setTransform(k, 0, 0, k, -x, -y);
        g.fillStyle = isi;
        g.fill(jalur);
        if (garis) {
          g.lineJoin = "round";
          g.lineWidth = 1.15 / s;
          g.strokeStyle = "#fff";
          g.stroke(jalur);
        }
        return el;
      };
      const atas = buat(BIRU, true);
      await cicil();
      const sisi = buat(SISI, false);
      await cicil();
      const terang = buat(PUNCAK, true);
      await cicil();
      const pucat = buat(PUCAT, true);
      hasil.push({ x, y, atas, sisi, terang, pucat, nama: b.hp ? null : buatNama(p.nama, b.d, b.s) });
      await cicil();
      if (mati || nomor !== nomorTata) return null;
    }

    const [el, g] = kanvasBaru((X1 - X0 + 8) * k, (Y1 - Y0 + 8) * k);
    g.setTransform(k, 0, 0, k, -(X0 - 4) * k, -(Y0 - 4) * k);
    g.fillStyle = PUCAT;
    daftar.forEach((p) => p.jalur && g.fill(p.jalur));
    await cicil();
    return mati || nomor !== nomorTata ? null : { gambar: hasil, dasar: el };
  }

  /** SVG .hero-peta-diam (beranda.css) memakai rumus skala dan posisi HP yang sama. */
  function hitungBidang(W: number, H: number): Bidang {
    const hp = W < LEBAR_HP;
    const lebar = X1 - X0;
    const tinggi = Y1 - Y0;
    const s = Math.max(
      hp
        ? Math.max(Math.min((H - 26) / tinggi, (W * 2.15) / lebar), (W - 24) / lebar)
        : Math.min((W * 0.95) / lebar, (H - 60) / tinggi),
      0.05,
    );
    return {
      W,
      H,
      d: Math.min(devicePixelRatio || 1, maksDpr),
      s,
      tx: W / 2 - TENGAH_X * s,
      ty: (hp ? (H - tinggi * s) / 2 + 6 : Math.max(16, (H - 24 - tinggi * s) / 2 + 4)) - Y0 * s,
      hp,
      geserMaks: Math.max(0, (lebar * s - W) / 2 + (hp ? 14 : 0)),
    };
  }

  /** Gambar lama tetap tampil sampai yang baru selesai, lalu diganti dalam satu tugas. */
  async function tata() {
    const nomor = ++nomorTata;
    if (!kanvas.clientWidth || !kanvas.clientHeight) return;
    const bidang = hitungBidang(kanvas.clientWidth, kanvas.clientHeight);
    const baru = await praRender(bidang, nomor);
    if (!baru) return;
    ({ W, H, d, s, tx, ty, hp, geserMaks } = bidang);
    ({ gambar, dasar } = baru);
    // Mengubah ukuran mengosongkan kanvas: gambar lagi di tugas yang sama, tanpa kedip.
    kanvas.width = Math.round(W * d);
    kanvas.height = Math.round(H * d);
    kunci = "";
    if (t > 0) gambarUlang(0);
    opsi.padaGambar();
    bangun();
  }

  const kameraKe = (x: number) => jepit((TENGAH_X - x) * s, -geserMaks, geserMaks);

  /** Majukan keadaan sebesar dt detik. Mengembalikan true bila gambarnya berubah. */
  function maju(dt: number): boolean {
    let depan: number | null = null;
    let tinggi = 0;
    let lebar = LEBAR_PEMBUKA;
    const pembuka = gerak && t < LAMA_PEMBUKA + 0.5;
    if (pembuka) {
      const u = t / LAMA_PEMBUKA;
      depan = campur(TIMUR, BARAT, u < 1 ? 1 - Math.pow(1 - u, 1.6) : u);
      tinggi = hp ? 16 : 21;
    } else {
      if (!siap) {
        siap = true;
        opsi.padaSiap();
      }
      const u = ((t - LAMA_PEMBUKA - JEDA_GELOMBANG) % PUTARAN) / LAMA_SAPUAN;
      if (gerak && t > LAMA_PEMBUKA + JEDA_GELOMBANG && u < 1 && !cocok) {
        depan = campur(TIMUR + LEBAR_SAPUAN, BARAT - LEBAR_SAPUAN, u);
        tinggi = hp ? 11 : 14;
        lebar = LEBAR_SAPUAN;
      }
    }

    const laju = gerak ? 1 - Math.exp(-dt * 9) : 1;
    let baru = "";
    for (const p of daftar) {
      const w = depan === null ? 0 : Math.exp(-(((p.cx - depan) / lebar) ** 2));
      const kena = cocok?.has(p.slug) ?? null;
      const dipilih = siap && (p.slug === aktif || p.slug === ditunjuk);
      if (pembuka) p.rona = Math.max(p.rona, halus(jepit((p.cx + 50 - depan!) / 195)));
      else p.rona += (1 - p.rona) * laju;

      const angkat = Math.max(
        w * tinggi,
        dipilih ? (p.slug === ditunjuk ? 15 : 11) : 0,
        kena ? 12 : 0,
      );
      p.angkat += (angkat - p.angkat) * (gerak && pembuka ? 1 - Math.exp(-dt * 22) : laju);
      if (Math.abs(angkat - p.angkat) < 0.05) p.angkat = angkat;
      p.puncak += (w * (pembuka ? 0.75 : 0.72) - p.puncak) * Math.min(1, laju * 2);
      if (p.puncak < 0.004) p.puncak = 0;
      const redup = kena === false ? 1 : 0;
      p.redup += (redup - p.redup) * laju;
      if (Math.abs(redup - p.redup) < 0.01) p.redup = redup;
      // Kartu sudah menyebut nama kecamatannya, dan titik penunjuk ada di tempat yang sama.
      const hilang = p.slug === aktif ? 1 : 0;
      p.namaHilang += (hilang - p.namaHilang) * laju;
      if (Math.abs(hilang - p.namaHilang) < 0.01) p.namaHilang = hilang;
      baru +=
        p.angkat.toFixed(1) +
        p.rona.toFixed(2) +
        p.puncak.toFixed(2) +
        p.redup.toFixed(2) +
        p.namaHilang.toFixed(2);
    }

    const pusat = cari(aktif);
    const tujuan =
      !hp || !geserMaks
        ? 0
        : pembuka && t < LAMA_PEMBUKA
          ? kameraKe(depan!)
          : kameraKe(pusat ? pusat.tengah[0] : TENGAH_X);
    kamera +=
      (tujuan - kamera) *
      (!gerak || t < 0.05 ? 1 : 1 - Math.exp(-dt * (t < LAMA_PEMBUKA ? 9 : 3.2)));
    if (Math.abs(tujuan - kamera) < 0.3) kamera = tujuan;
    baru += kamera.toFixed(1);

    if (baru === kunci) return false;
    kunci = baru;
    return true;
  }

  function lukis() {
    if (!c || !dasar) return;
    const skalaAngkat = (hp ? 0.8 : 1) * d;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.clearRect(0, 0, kanvas.width, kanvas.height);
    const ox = Math.round(d * (tx + kamera));
    const oy = Math.round(d * ty);
    c.drawImage(dasar, Math.round((X0 - 4) * d * s) + ox, Math.round((Y0 - 4) * d * s) + oy);

    const langkah = Math.max(2, Math.round(2 * d));
    daftar.forEach((p, i) => {
      if (p.rona < 0.01) return;
      const g = gambar[i];
      const naik = Math.round(p.angkat * skalaAngkat);
      const x = g.x + ox;
      const y = g.y + oy;
      const alfa = p.rona * (1 - p.redup * 0.8);
      if (naik > 0 && p.rona > 0.25) {
        c.globalAlpha = 1;
        for (let k = 0; k < naik; k += langkah) c.drawImage(g.sisi, x, y - k);
      }
      if (alfa < 0.99) {
        c.globalAlpha = 1;
        c.drawImage(g.pucat, x, y - naik);
      }
      c.globalAlpha = alfa;
      c.drawImage(g.atas, x, y - naik);
      if (p.puncak > 0.01) {
        c.globalAlpha = p.puncak * alfa;
        c.drawImage(g.terang, x, y - naik);
      }
      const alfaNama = p.rona * (1 - p.redup) * (1 - p.namaHilang);
      if (g.nama && alfaNama > 0.01) {
        c.globalAlpha = alfaNama;
        c.drawImage(
          g.nama,
          Math.round(p.tengah[0] * s * d - g.nama.width / 2) + ox,
          Math.round(p.tengah[1] * s * d - g.nama.height / 2) + oy - naik,
        );
      }
    });
    c.globalAlpha = 1;
  }

  /** Mengembalikan true bila kanvas digambar ulang. */
  function gambarUlang(dt: number): boolean {
    if (!maju(dt)) return false;
    const mulai = performance.now();
    lukis();
    bebanMs += performance.now() - mulai;
    // Turunkan mutu otomatis di perangkat lambat.
    if (++nBeban === 20) {
      const rata = bebanMs / nBeban;
      bebanMs = nBeban = 0;
      if (siap && rata > 7 && d > 1) {
        maksDpr = Math.max(1, d - 0.5);
        queueMicrotask(() => {
          if (!mati) void tata();
        });
      }
    }
    opsi.padaGambar();
    return true;
  }

  function putar(ms: number) {
    bingkai = 0;
    if (mati || !W || !terlihat || document.hidden) {
      sebelum = null;
      return;
    }
    const kini = ms / 1000;
    const dt = sebelum === null ? 0 : Math.min(0.06, kini - sebelum);
    t += sebelum === null ? 0.001 : Math.min(0.25, kini - sebelum);
    sebelum = kini;
    const berubah = gambarUlang(dt);
    diam = berubah ? 0 : diam + 1;
    const sisa = sisaKeGelombang();
    if (diam < BINGKAI_DIAM || sisa <= 0) {
      jadwalkan();
      return;
    }
    // Tidak ada yang bergerak: tidur sampai gelombang berikutnya atau dibangunkan.
    sebelum = null;
    tidurSejak = performance.now();
    if (Number.isFinite(sisa)) jamBangun = setTimeout(bangun, sisa * 1000);
  }

  function jadwalkan() {
    if (!layarSentuh) {
      bingkai = requestAnimationFrame(putar);
      return;
    }
    // Layar sentuh: ±42 gambar per detik. Bingkai di antaranya tidak diminta sama sekali.
    jamBangun = setTimeout(() => {
      if (!bingkai && !mati) bingkai = requestAnimationFrame(putar);
    }, JEDA_SENTUH_MS);
  }

  /** Detik sampai gelombang berikutnya; 0 selama ada gelombang. */
  function sisaKeGelombang(): number {
    if (!siap) return 0;
    if (!gerak || cocok) return Infinity;
    const lewat = t - LAMA_PEMBUKA - JEDA_GELOMBANG;
    if (lewat < 0) return -lewat;
    const fase = lewat % PUTARAN;
    return fase < LAMA_SAPUAN ? 0 : PUTARAN - fase;
  }

  function bangun() {
    if (bingkai || mati) return;
    clearTimeout(jamBangun);
    diam = 0;
    if (tidurSejak !== null) {
      // Waktu tidur tetap dihitung supaya jarak antargelombang tidak berubah.
      t += (performance.now() - tidurSejak) / 1000;
      tidurSejak = null;
    }
    bingkai = requestAnimationFrame(putar);
  }

  const ro = new ResizeObserver(() => void tata());
  ro.observe(kanvas);
  const io = new IntersectionObserver(([e]) => {
    terlihat = e.isIntersecting;
    bangun(); // di luar layar: satu bingkai, lalu berhenti
  });
  io.observe(kanvas);
  document.addEventListener("visibilitychange", bangun);
  // Nama kecamatan digambar ulang setelah hurufnya selesai dimuat.
  const huruf = `600 18px ${gaya.fontFamily}`;
  if (!document.fonts.check(huruf))
    document.fonts.load(huruf).then(
      () => {
        if (mati || hp) return;
        if (!W) return void tata();
        gambar.forEach((g, i) => (g.nama = buatNama(daftar[i].nama, d, s)));
        kunci = "";
        bangun();
      },
      () => {},
    );

  return {
    siap: () => siap,
    ukuran: () => ({ W, H, hp }),
    /** Posisi titik tengah kecamatan di kanvas (px CSS), ikut terangkat. */
    posisi(slug: string) {
      const p = cari(slug);
      if (!p) return null;
      return {
        x: p.tengah[0] * s + tx + kamera,
        y: p.tengah[1] * s + ty - p.angkat * (hp ? 0.8 : 1),
      };
    },
    /** Kecamatan di titik (x, y) kanvas, dalam px CSS. */
    kena(x: number, y: number): string | null {
      const wx = (x - tx - kamera) / s;
      const wy = (y - ty) / s;
      const longgar = (hp ? 16 : 5) / s;
      c.setTransform(1, 0, 0, 1, 0, 0);
      for (let i = daftar.length; i--; ) {
        const p = daftar[i];
        const [x0, y0, x1, y1] = p.kotak;
        if (!p.jalur) continue;
        if (wx < x0 - longgar || wx > x1 + longgar || wy < y0 - longgar || wy > y1 + longgar)
          continue;
        const naik = (p.angkat * (hp ? 0.8 : 1)) / s;
        if (c.isPointInPath(p.jalur, wx, wy + naik) || c.isPointInPath(p.jalur, wx, wy))
          return p.slug;
      }
      return null;
    },
    aturAktif(slug: string | null) {
      aktif = slug;
      bangun();
    },
    aturDitunjuk(slug: string | null) {
      ditunjuk = slug;
      bangun();
    },
    aturCocok(slugs: string[] | null) {
      cocok = slugs && new Set(slugs);
      bangun();
    },
    aturGerak(nyala: boolean) {
      gerak = nyala;
      bangun();
    },
    hancur() {
      mati = true;
      cancelAnimationFrame(bingkai);
      clearTimeout(jamBangun);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", bangun);
    },
  };
}
