/**
 * Pemeriksaan ringan di browser, supaya zod tidak ikut terkirim ke pengunjung. Batasnya sama
 * dengan inquirySubmitSchema (dijaga tests/unit/inquiry-form.test.ts); keputusan akhirnya
 * tetap di server.
 */
export const PESAN_MAKS = 2000;

// Pola email yang dipakai zod.
const EMAIL =
  /^(?!\.)(?!.*\.\.)([A-Za-z0-9_'+\-.]*)[A-Za-z0-9_+-]@([A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/;

const antara = (teks: string, min: number, maks: number) => {
  const n = teks.trim().length;
  return n >= min && n <= maks;
};

export const emailSah = (teks: string) => EMAIL.test(teks.trim()) && teks.trim().length <= 190;

/** Urutannya sama dengan urutan kolom di layar: fokus pindah ke yang salah paling atas. */
export const KOLOM = ["message", "name", "email", "phone", "organization", "consent"] as const;
export type Kolom = (typeof KOLOM)[number];

const SAH: Record<Kolom, (nilai: string) => boolean> = {
  // Baris baru dikirim browser sebagai dua karakter.
  message: (v) => antara(v.replace(/\r?\n/g, "\r\n"), 10, PESAN_MAKS),
  name: (v) => antara(v, 2, 120),
  email: emailSah,
  phone: (v) => antara(v, 0, 30),
  organization: (v) => antara(v, 0, 150),
  consent: (v) => v === "on",
};

export const kolomSah = (kolom: Kolom, nilai: string) => SAH[kolom](nilai);

/** Isi form dalam satu objek; kotak persetujuan yang kosong tidak punya nilai. */
export function kolomSalah(data: FormData): Kolom[] {
  return KOLOM.filter((k) => !kolomSah(k, String(data.get(k) ?? "")));
}

/** Panjang pesan seperti yang dihitung server. */
export const panjangPesan = (pesan: string) => pesan.replace(/\r?\n/g, "\r\n").length;

/** Baris yang dibuka oleh kalimat topik; pengunjung boleh menyambungnya di baris yang sama. */
const barisTopik = (baris: string[], kalimat: string) =>
  baris.findIndex((b) => `${b.trim()} `.startsWith(`${kalimat} `));

export const punyaTopik = (pesan: string, kalimat: string) =>
  barisTopik(pesan.split("\n"), kalimat) >= 0;

/**
 * Menambahkan kalimat topik di baris baru, atau mengambilnya kembali bila sudah ada. Tulisan
 * pengunjung tidak pernah ikut terhapus.
 */
export function ubahTopik(pesan: string, kalimat: string): string {
  const baris = pesan.split("\n");
  const i = barisTopik(baris, kalimat);
  if (i >= 0) {
    const sambungan = baris[i].trim().slice(kalimat.length).trimStart();
    return baris.toSpliced(i, 1, ...(sambungan ? [sambungan] : [])).join("\n");
  }
  if (!pesan.trim()) return kalimat;
  return pesan.endsWith("\n") ? pesan + kalimat : `${pesan}\n${kalimat}`;
}
