// Peta Indonesia hanya dekorasi: tidak ada data yang ditaruh di atasnya.
const BERKAS = "/images/peta-indonesia.svg";
const VIEW_BOX = "590 400 1866 740";

export const WILAYAH = [
  "sumatra",
  "jawa",
  "balinusra",
  "kalimantan",
  "sulawesi",
  "maluku",
  "papua",
] as const;

/** Seluruh peta satu warna (warna dari CSS pemakai). */
export function PetaIndonesia({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox={VIEW_BOX} aria-hidden="true" focusable="false">
      <use href={`${BERKAS}#semua`} />
    </svg>
  );
}

/** Peta per wilayah; `nyala` = indeks wilayah yang disorot. */
export function PetaWilayah({ nyala, className }: { nyala: number; className?: string }) {
  return (
    <svg className={className} viewBox={VIEW_BOX} aria-hidden="true" focusable="false">
      {WILAYAH.map((w, i) => (
        <use key={w} href={`${BERKAS}#wil-${w}`} data-nyala={i === nyala ? "" : undefined} />
      ))}
    </svg>
  );
}
