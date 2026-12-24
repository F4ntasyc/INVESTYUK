"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { keAlamat, type Kueri } from "@/lib/peluang/kueri";

/**
 * Filter dari alamat halaman. `pindah` menulis alamat baru tanpa menggulir ke atas; selama
 * server menghitung hasilnya, pilihan pengunjung sudah tampil lewat nilai optimistis.
 */
export function useKueri(dariAlamat: Kueri) {
  const router = useRouter();
  const [memuat, mulai] = useTransition();
  const [kueri, setKueri] = useOptimistic(dariAlamat);
  const pindah = (baru: Kueri) =>
    mulai(() => {
      setKueri(baru);
      router.replace(keAlamat(baru), { scroll: false });
    });
  return { kueri, memuat, pindah };
}
