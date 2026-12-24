import type { RupiahPendek } from "@/lib/format";
import { AngkaNaik } from "./angka-naik";

const PITA = [..."01234567890123456789"].join("\n");

/**
 * Angka berputar murni CSS: tiap digit adalah pita 0-9 yang bergeser ke angkanya, jadi
 * bergerak sejak halaman pertama digambar tanpa menunggu JavaScript.
 */
export function AngkaBerputar({ teks, urutan = 0 }: { teks: string; urutan?: number }) {
  return (
    <span className="odo" style={{ "--w": urutan } as React.CSSProperties}>
      {[...teks].map((d, i) =>
        /\d/.test(d) ? (
          <span key={i} className="odo-digit">
            <em>{d}</em>
            <i style={{ "--d": Number(d) + 10, "--n": i } as React.CSSProperties}>{PITA}</i>
          </span>
        ) : (
          <span key={i}>{d}</span>
        ),
      )}
    </span>
  );
}

/**
 * Angka utama dengan satuan yang lebih kecil. Pembaca layar mendapat nilai akhirnya.
 * `langsung`: untuk angka di layar pertama; tanpa itu, menghitung naik saat pertama terlihat.
 */
export function AngkaBesar({
  nilai: { awalan, angka, satuan },
  langsung = false,
}: {
  nilai: RupiahPendek;
  langsung?: boolean;
}) {
  return (
    <span className="angka-besar">
      <span className="sr-only">{`${awalan}${angka} ${satuan}`.trim()}</span>
      <span aria-hidden>
        {/* Induknya flex, yang membuang spasi biasa di ujung "IDR ". */}
        {awalan.replace(" ", "\u00a0")}
        {langsung ? <AngkaBerputar teks={angka} /> : <AngkaNaik teks={angka} />}
        {satuan ? <small>{satuan}</small> : null}
      </span>
    </span>
  );
}
