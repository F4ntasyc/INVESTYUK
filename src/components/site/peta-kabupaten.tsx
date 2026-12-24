import { KECAMATAN_PETA, PETA_VIEW_BOX } from "@/lib/peta/kecamatan";

/** Bentuk satu kecamatan (kec-<slug>) atau seluruh peta ("semua"), dipakai lewat <use>. */
export const bentukPeta = (id: string) => `/images/peta-kabupaten.svg#${id}`;

/** Seluruh peta Kabupaten ABC satu warna (warna dari CSS pemakai). Hanya dekorasi. */
export function PetaKabupaten({
  className,
  preserveAspectRatio,
  viewBox = PETA_VIEW_BOX,
}: {
  className?: string;
  preserveAspectRatio?: string;
  viewBox?: string;
}) {
  return (
    <svg
      className={className}
      viewBox={viewBox}
      preserveAspectRatio={preserveAspectRatio}
      aria-hidden="true"
      focusable="false"
    >
      <use href={bentukPeta("semua")} />
    </svg>
  );
}

/** Peta per kecamatan; `nyala` = indeks kecamatan yang disorot. */
export function PetaKecamatan({ nyala, className }: { nyala: number; className?: string }) {
  return (
    <svg className={className} viewBox={PETA_VIEW_BOX} aria-hidden="true" focusable="false">
      {KECAMATAN_PETA.map((k, i) => (
        <use
          key={k.slug}
          href={bentukPeta(`kec-${k.slug}`)}
          data-nyala={i === nyala ? "" : undefined}
        />
      ))}
    </svg>
  );
}
