"use client";

import { useTranslations } from "next-intl";
import { isi } from "@/lib/teks";
import { setCentang, useCentang } from "./centang";

export type Syarat = { kunci: string; teks: string };

/** Daftar dokumen yang bisa ditandai siap. */
export function DaftarSyarat({ syarat }: { syarat: Syarat[] }) {
  const siap = useCentang();
  return (
    <ul className="syarat">
      {syarat.map(({ kunci, teks }) => (
        <li key={kunci}>
          <label>
            <input
              type="checkbox"
              checked={siap.includes(kunci)}
              onChange={(e) => setCentang(kunci, e.target.checked)}
            />
            <span>{teks}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}

/** "2 dari 4 siap", di sebelah judul bagian syarat. */
export function JumlahSiap({ kunci }: { kunci: string[] }) {
  const t = useTranslations("keputusan.centang");
  const siap = useCentang();
  return (
    <p className="syarat-jumlah perlu-js" role="status">
      <b>{kunci.filter((k) => siap.includes(k)).length}</b>{" "}
      {isi(t.raw("siap"), { total: kunci.length })}
    </p>
  );
}
