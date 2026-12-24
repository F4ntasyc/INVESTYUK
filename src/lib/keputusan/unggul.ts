// Tanda unggul di /bandingkan. Nilai investasi sengaja tidak ada: modal besar atau kecil
// bukan soal baik atau buruk.
export const ASPEK_UNGGUL = ["roi", "balikModal", "pekerja"] as const;
export type AspekUnggul = (typeof ASPEK_UNGGUL)[number];
type Angka = { roi: number; balikModal: number; pekerja: number | null };

/** Per aspek, peluang mana yang unggul. Seri: semuanya. Semua sama atau tanpa pembanding: tidak ada. */
export function tandaUnggul(daftar: readonly Angka[]): Record<AspekUnggul, boolean[]> {
  const tandai = (aspek: AspekUnggul) => {
    const nilai = daftar.map((d) => d[aspek]);
    const ada = nilai.filter((v): v is number => v !== null);
    if (new Set(ada).size < 2) return nilai.map(() => false);
    const terbaik = aspek === "balikModal" ? Math.min(...ada) : Math.max(...ada);
    return nilai.map((v) => v === terbaik);
  };
  return { roi: tandai("roi"), balikModal: tandai("balikModal"), pekerja: tandai("pekerja") };
}

/** Untuk kalimat ringkas: hanya yang unggul sendirian, dikumpulkan per peluang. */
export function unggulSendiri(
  tanda: Record<AspekUnggul, boolean[]>,
): { indeks: number; aspek: AspekUnggul[] }[] {
  const per = new Map<number, AspekUnggul[]>();
  for (const aspek of ASPEK_UNGGUL) {
    if (tanda[aspek].filter(Boolean).length !== 1) continue;
    const i = tanda[aspek].indexOf(true);
    per.set(i, [...(per.get(i) ?? []), aspek]);
  }
  return [...per].map(([indeks, aspek]) => ({ indeks, aspek }));
}
