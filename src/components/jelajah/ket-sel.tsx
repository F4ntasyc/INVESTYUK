"use client";

import { useState } from "react";

/** Menulis isi [data-ket] dari sel yang ditunjuk atau difokus di bawah tabel. */
export function KetSel({ children, awal }: { children: React.ReactNode; awal: React.ReactNode }) {
  const [ket, setKet] = useState<string | null>(null);
  const baca = (e: React.SyntheticEvent) =>
    setKet((e.target as Element).closest<HTMLElement>("[data-ket]")?.dataset.ket ?? null);
  return (
    <div onPointerOver={baca} onPointerLeave={() => setKet(null)} onFocus={baca}>
      {children}
      {/* Nama dan jumlahnya sudah ada di label tiap sel. */}
      <p className="sebaran-ket" aria-hidden="true">
        {ket ?? awal}
      </p>
    </div>
  );
}
