// Letak kartu penunjuk di peta hero. Fungsi murni; satuannya piksel dari sudut area peta.

/** Jarak kartu dari tepi area peta, supaya tidak menyentuh contoh pencarian di atasnya. */
const TEPI = 10;

const jepit = (v: number, a: number, b: number) => Math.max(a, Math.min(v, b));

export type Letak = {
  /** Sudut kiri atas kartu. */
  x: number;
  y: number;
  /** Ujung garis penunjuk di kartu. */
  ujungX: number;
  ujungY: number;
};

/** Kartu selalu di dalam area peta dan sedapat mungkin tidak menutupi titiknya. */
export function letakKartu({
  titik: p,
  area: { W, H },
  kartu: { w, h },
  hp,
  sisi: [kanan, bawah],
}: {
  titik: { x: number; y: number };
  area: { W: number; H: number };
  kartu: { w: number; h: number };
  hp: boolean;
  sisi: [kanan: boolean, bawah: boolean];
}): Letak {
  const x = jepit(hp ? p.x - w / 2 : kanan ? p.x + 38 : p.x - 38 - w, TEPI, W - w - TEPI);
  const turun = hp ? p.y <= H / 2 : bawah;
  const y = jepit(turun ? p.y + 30 : p.y - h - 30, TEPI, Math.max(TEPI, H - h - TEPI));
  return {
    x,
    y,
    ujungX: jepit(p.x, x + 16, x + w - 16),
    ujungY: jepit(p.y, y, y + h),
  };
}
