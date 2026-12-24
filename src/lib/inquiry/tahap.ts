export const TAHAP = ["NEW", "IN_PROGRESS", "REPLIED", "DONE"] as const;
export type Tahap = (typeof TAHAP)[number];

type Kejadian = { type: string; toStatus: Tahap | null; createdAt: string };

/** Kapan tiap tahap pertama kali dicapai; null bila dilewati atau belum sampai. */
export function tanggalTahap(
  status: Tahap,
  dibuat: string,
  kejadian: Kejadian[],
): (string | null)[] {
  const kini = TAHAP.indexOf(status);
  return TAHAP.map((tahap, i) => {
    if (i > kini) return null;
    if (i === 0) return dibuat;
    return kejadian.find((k) => k.toStatus === tahap)?.createdAt ?? null;
  });
}

const HARI_MS = 86_400_000;

/** Selisih hari kalender di zona waktu setempat; 0 = hari yang sama. */
export function selisihHari(dari: string, sampai: string): number {
  const hari = (iso: string) => {
    const t = new Date(iso);
    return Date.UTC(t.getFullYear(), t.getMonth(), t.getDate());
  };
  return Math.max(0, Math.round((hari(sampai) - hari(dari)) / HARI_MS));
}
