import { KECAMATAN_PETA } from "@/lib/peta/kecamatan";
import { JALAN_KECIL, JALAN_UTAMA, RUTE_KAPAL } from "@/lib/peta/pin";

/** Jalan, pusat kecamatan, dan rute kapal. Dipakai sebagai `lapisan` PetaHidup bergaya "datar". */
export function JalanPeta() {
  return (
    <g className="peta-jalan" aria-hidden="true">
      <path className="jalan-kecil" d={JALAN_KECIL} />
      <path className="jalan-utama" d={JALAN_UTAMA} pathLength={1} />
      {KECAMATAN_PETA.map(({ slug, tengah: [x, y] }) => (
        <circle key={slug} cx={x} cy={y} r="7" />
      ))}
      {RUTE_KAPAL.map((d) => (
        <path key={d} className="rute-kapal" d={d} />
      ))}
    </g>
  );
}

/** Variabel letak untuk kelas .peta-titik, dalam satuan peta. */
export const letakTitik = ([x, y]: readonly [number, number]) =>
  ({ "--x": x, "--y": y }) as React.CSSProperties;
