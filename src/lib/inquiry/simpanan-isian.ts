// Isian form inquiry yang belum dikirim, hanya di tab ini (sessionStorage). Bila browser
// menolak, form tetap berfungsi tanpa simpanan.
const KUNCI = "investyuk:isian-inquiry";

/** Persetujuan, jebakan spam, CAPTCHA, dan waktu mulai mengisi sengaja tidak ikut disimpan. */
export const KOLOM_ISIAN = ["message", "name", "email", "phone", "organization"] as const;
type NamaIsian = (typeof KOLOM_ISIAN)[number] | "opportunitySlug";
export type Isian = Partial<Record<NamaIsian, string>>;

export function bacaIsian(): Isian | null {
  try {
    const nilai: unknown = JSON.parse(window.sessionStorage.getItem(KUNCI) ?? "null");
    if (!nilai || typeof nilai !== "object") return null;
    return Object.fromEntries(
      [...KOLOM_ISIAN, "opportunitySlug"].flatMap((k) => {
        const isi = (nilai as Record<string, unknown>)[k];
        return typeof isi === "string" ? [[k, isi]] : [];
      }),
    );
  } catch {
    return null;
  }
}

/** `slug` = peluang yang dipilih, atau "none" untuk pertanyaan umum. */
export function simpanIsian(data: FormData, slug: string) {
  try {
    const isian: Isian = { opportunitySlug: slug };
    for (const k of KOLOM_ISIAN) isian[k] = String(data.get(k) ?? "");
    window.sessionStorage.setItem(KUNCI, JSON.stringify(isian));
  } catch {
    /* penyimpanan browser diblokir atau penuh */
  }
}

export function hapusIsian() {
  try {
    window.sessionStorage.removeItem(KUNCI);
  } catch {
    /* penyimpanan browser diblokir */
  }
}
