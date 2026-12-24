import { PetaKabupaten } from "@/components/site/peta-kabupaten";
import { Link } from "@/i18n/navigation";

type Tujuan = { href: string; teks: string };

/** Ajakan penutup halaman: bidang biru dengan peta samar dan dua tujuan. */
export function AjakanBiru({
  judul,
  utama,
  kedua,
}: {
  judul: string;
  utama: Tujuan;
  kedua: Tujuan;
}) {
  return (
    <section className="ajakan" aria-labelledby="ajakan-judul">
      <PetaKabupaten className="ajakan-peta" preserveAspectRatio="xMidYMid slice" />
      <div className="ajakan-isi">
        <h2 id="ajakan-judul">{judul}</h2>
        <div className="ajakan-tombol">
          <Link className="tombol" href={utama.href}>
            {utama.teks}
          </Link>
          <Link className="tombol tombol-garis" href={kedua.href}>
            {kedua.teks}
          </Link>
        </div>
      </div>
    </section>
  );
}
