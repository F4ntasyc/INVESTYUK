import { bentukPeta } from "@/components/site/peta-kabupaten";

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
