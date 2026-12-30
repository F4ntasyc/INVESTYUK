// Simpanan data di memori yang dipakai bersama semua permintaan. HANYA untuk data publik yang
// sama bagi semua orang; sesi, peluang tersimpan, dan data pribadi tidak boleh lewat sini.
// Cukup untuk satu proses server, sama seperti rate limit.
type Isi = { nilai?: unknown; habis: number; proses?: Promise<unknown> };

// globalThis: halaman, route handler, dan server action bisa berada di bundel yang berbeda.
const global = globalThis as unknown as { simpananPublik?: Map<string, Isi> };
const semua = (global.simpananPublik ??= new Map<string, Isi>());

/**
 * Permintaan bersamaan berbagi satu pembacaan, dan kegagalan tidak disimpan. Isinya dipakai
 * bersama, jadi pemanggil tidak boleh mengubahnya.
 */
export function ambilSimpanan<T>(kunci: string, ttlMs: number, muat: () => Promise<T>): Promise<T> {
  const ada = semua.get(kunci);
  if (ada?.proses) return ada.proses as Promise<T>;
  if (ada && ada.habis > Date.now()) return Promise.resolve(ada.nilai as T);

  const isi: Isi = { habis: 0 };
  const proses = muat().then(
    (nilai) => {
      isi.nilai = nilai;
      isi.habis = Date.now() + ttlMs;
      isi.proses = undefined;
      return nilai;
    },
    (galat: unknown) => {
      if (semua.get(kunci) === isi) semua.delete(kunci);
      throw galat;
    },
  );
  isi.proses = proses;
  semua.set(kunci, isi);
  return proses;
}

/**
 * Dipanggil setiap kali data publik berubah. Pembacaan yang sedang berjalan ikut dilepas,
 * supaya data lama tidak tersimpan sesudah perubahan.
 */
export function buangSimpanan() {
  semua.clear();
}
