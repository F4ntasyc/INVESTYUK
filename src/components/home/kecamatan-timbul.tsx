import { bentukPeta, PetaKabupaten } from "@/components/site/peta-kabupaten";
import { cariKecamatan, KECAMATAN_PETA } from "@/lib/peta/kecamatan";

const LAPIS = 5;

/** Bentuk kecamatan yang tampak tebal: 5 lapis sisi + permukaan (gaya .timbul di beranda.css). */
export function Timbul({ slug }: { slug: string }) {
  const href = bentukPeta(`kec-${slug}`);
  return (
    <>
      <g className="timbul-sisi">
        {Array.from({ length: LAPIS }, (_, i) => (
          <use key={i} href={href} style={{ "--i": i } as React.CSSProperties} />
        ))}
      </g>
      <use className="timbul-atas" href={href} style={{ "--i": LAPIS } as React.CSSProperties} />
    </>
  );
}

/** Gambar kartu: kecamatan peluang timbul biru, tetangganya datar dan muda. */
export function KecamatanTimbul({ slug }: { slug: string }) {
  const k = cariKecamatan(slug);
  // Kecamatan yang belum ada di peta: hanya peta polos, tanpa bentuk yang disorot.
  if (!k) return <PetaKabupaten className="timbul-polos" />;

  const [x0, y0, x1, y1] = k.kotak;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const w = Math.max((x1 - x0) * 1.55, (y1 - y0) * 2.25);
  const h = w * 0.7;
  const tetangga = KECAMATAN_PETA.filter(
    ({ slug: s, kotak: [a0, b0, a1, b1] }) =>
      s !== slug &&
      a1 > cx - w * 0.75 &&
      a0 < cx + w * 0.75 &&
      b1 > cy - h * 0.9 &&
      b0 < cy + h * 0.9,
  );

  return (
    <svg
      className="timbul"
      viewBox={[cx - w / 2, cy - h / 2, w, h].map((n) => n.toFixed(1)).join(" ")}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
      style={
        { "--u": `${(w * 0.0085).toFixed(2)}px`, "--sw": (w / 330).toFixed(2) } as React.CSSProperties
      }
    >
      <g className="timbul-tetangga">
        {tetangga.map((n) => (
          <use key={n.slug} href={bentukPeta(`kec-${n.slug}`)} />
        ))}
      </g>
      <Timbul slug={slug} />
      <circle
        className="timbul-titik"
        cx={k.tengah[0]}
        cy={k.tengah[1]}
        r={(w / 62).toFixed(2)}
        style={{ "--i": LAPIS } as React.CSSProperties}
      />
    </svg>
  );
}
