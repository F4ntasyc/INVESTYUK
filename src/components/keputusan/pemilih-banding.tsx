"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { KotakCari, type Calon } from "@/components/site/kotak-cari";
import { bacaBanding } from "@/components/site/pilihan-banding";
import { useRouter } from "@/i18n/navigation";
import { TautanBanding } from "./tautan-banding";

const Buka = createContext<{ buka: boolean; setBuka: (buka: boolean) => void }>({
  buka: false,
  setBuka: () => {},
});

/** Menyimpan apakah kotak "Tambah peluang" sedang terbuka. */
export function RuangPemilih({ children }: { children: React.ReactNode }) {
  const [buka, setBuka] = useState(false);
  return <Buka value={{ buka, setBuka }}>{children}</Buka>;
}

export function TombolTambah() {
  const t = useTranslations("keputusan.banding");
  const { buka, setBuka } = useContext(Buka);
  return (
    <button
      id="tambah-banding"
      type="button"
      className="banding-tambah perlu-js"
      aria-expanded={buka}
      onClick={() => setBuka(!buka)}
    >
      <Plus aria-hidden />
      {t("tambah")}
    </button>
  );
}

/** Pencarian peluang untuk ditambahkan ke perbandingan. */
export function KotakPemilih({
  ids,
  awal,
  tetap = false,
}: {
  ids: number[];
  /** Isi daftar sebelum mengetik. */
  awal: Calon[];
  /** Selalu terbuka, untuk halaman yang masih kosong. */
  tetap?: boolean;
}) {
  const t = useTranslations("keputusan.banding");
  const { buka, setBuka } = useContext(Buka);
  if (!tetap && !buka) return null;

  return (
    <KotakCari
      label={t("tambah")}
      awal={awal}
      kecuali={ids}
      tetap={tetap}
      onTutup={() => {
        setBuka(false);
        document.getElementById("tambah-banding")?.focus();
      }}
      bungkus={(o, isi) => (
        <TautanBanding ids={[...ids, o.id]} replace scroll={false}>
          {isi}
        </TautanBanding>
      )}
    />
  );
}

/**
 * /bandingkan tanpa ?ids=: bila browser ini sudah punya pilihan, pindah ke alamat lengkapnya.
 * Selain itu tampilkan `children` (keadaan kosong dari server).
 */
export function PilihanTersimpan({ children }: { children: React.ReactNode }) {
  const t = useTranslations("keputusan.banding");
  const router = useRouter();
  const [memuat, setMemuat] = useState(false);

  useEffect(() => {
    const ids = bacaBanding();
    if (ids.length === 0) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- baru bisa dibaca di browser
    setMemuat(true);
    router.replace(`/bandingkan?ids=${ids.join(",")}`, { scroll: false });
  }, [router]);

  return memuat ? (
    <p className="banding-memuat" role="status">
      {t("memuat")}
    </p>
  ) : (
    children
  );
}

/** Judul halaman; menerima fokus bila tombol yang tadi ditekan sudah hilang dari halaman. */
export function JudulBanding({ kunci, children }: { kunci: string; children: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const lama = useRef(kunci);
  useEffect(() => {
    if (lama.current === kunci) return;
    lama.current = kunci;
    if (!document.activeElement || document.activeElement === document.body)
      ref.current?.focus({ preventScroll: true });
  }, [kunci]);
  return (
    <h1 ref={ref} tabIndex={-1}>
      {children}
    </h1>
  );
}
