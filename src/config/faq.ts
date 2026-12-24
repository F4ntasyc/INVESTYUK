/**
 * Tautan di bawah jawaban FAQ, menurut pertanyaan versi Indonesia (tabel faqs tidak punya
 * slug). Pertanyaan yang diubah lewat dashboard kehilangan tautannya, jawabannya tetap utuh.
 * `teks` = key di content.faq.links.
 */
export const TAUTAN_FAQ: Record<string, { href: string; teks: TautanFaqKey }> = {
  "Apakah saya harus membuat akun untuk mengajukan inquiry?": { href: "/inquiry", teks: "inquiry" },
  "Bagaimana cara melacak inquiry saya?": { href: "/lacak", teks: "lacak" },
  "Apakah angka nilai investasi dan ROI di situs ini pasti?": {
    href: "/edukasi/memahami-roi-dan-masa-balik-modal",
    teks: "roi",
  },
  "Apakah INVESTYUK memberi saran investasi?": { href: "/tentang", teks: "tentang" },
  "Siapa yang akan menanggapi inquiry saya?": { href: "/sektor", teks: "sektor" },
  "Berapa lama inquiry biasanya ditanggapi?": { href: "/lacak", teks: "lacak" },
  "Data pribadi apa yang dikumpulkan saat saya mengirim inquiry?": {
    href: "/kebijakan-privasi",
    teks: "privasi",
  },
  "Bisakah saya meminta data saya dihapus?": {
    href: "/kebijakan-privasi#hapus-data",
    teks: "hapus",
  },
  "Apakah investor perorangan atau UMKM bisa berinvestasi?": {
    href: "/peluang?maks=1000",
    teks: "kecil",
  },
};

export type TautanFaqKey =
  | "inquiry"
  | "lacak"
  | "roi"
  | "tentang"
  | "sektor"
  | "privasi"
  | "hapus"
  | "kecil";
