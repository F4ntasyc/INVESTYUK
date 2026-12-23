"use client";

import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import type { NavPreview } from "@/lib/data/nav";
import { KECAMATAN_PETA } from "@/lib/peta/kecamatan";
import { useGerak } from "./gerak";
import { NavIkon } from "./nav-ikon";
import {
  isActiveChild,
  isActiveGroup,
  isActivePath,
  isGroup,
  tujuan,
  type NavGroup,
  type NavItem,
} from "./nav-items";
import { PetaKecamatan } from "./peta-kabupaten";

const ID_PANEL = "nav-panel";
const JEDA_TUTUP_MS = 160;
const JEDA_KECAMATAN_MS = 1500;

type Baris = { kiri: string; kanan?: string };

/** Peta dekoratif; kecamatan menyala bergantian selama `jalan`. */
function PratinjauPeta({ jalan, keterangan }: { jalan: boolean; keterangan?: string }) {
  const [nyala, setNyala] = useState(0);
  const gerak = useGerak();

  useEffect(() => {
    if (!jalan || gerak === "mati") return;
    const jam = setInterval(
      () => setNyala((i) => (i + 1) % KECAMATAN_PETA.length),
      JEDA_KECAMATAN_MS,
    );
    return () => {
      clearInterval(jam);
      setNyala(0);
    };
  }, [jalan, gerak]);

  return (
    <>
      <PetaKecamatan nyala={nyala} className="nav-peta" />
      {keterangan ? <p className="nav-keterangan">{keterangan}</p> : null}
    </>
  );
}

function PratinjauDaftar({ baris, rapat }: { baris: Baris[]; rapat: boolean }) {
  return (
    <ul className="nav-baris" data-rapat={rapat ? "" : undefined}>
      {baris.map((b, i) => (
        <li key={i} style={{ "--i": i } as React.CSSProperties}>
          <span>{b.kiri}</span>
          {b.kanan ? <b>{b.kanan}</b> : null}
        </li>
      ))}
    </ul>
  );
}

function useBaris(preview: NavPreview | null): Record<string, Baris[]> {
  const t = useTranslations("kerangka.pratinjau");
  if (!preview) return {};
  const jumlah = (x: { nama: string; jumlah: number }) => ({
    kiri: x.nama,
    kanan: t("peluang", { n: x.jumlah }),
  });
  return {
    sektor: preview.sektor.map(jumlah),
    lokasi: preview.lokasi.map(jumlah),
    prosedur: preview.prosedur.map((x, i) => ({ kiri: `${i + 1}. ${x.judul}` })),
    edukasi: preview.edukasi.map((x) => ({ kiri: x.judul, kanan: t("menit", { n: x.menit }) })),
    faq: preview.faq.map((x) => ({ kiri: x.tanya })),
  };
}

export function DesktopNav({
  items,
  label,
  preview,
}: {
  items: NavItem[];
  label: string;
  preview: NavPreview | null;
}) {
  const pathname = usePathname();
  const t = useTranslations("kerangka.pratinjau");
  const baris = useBaris(preview);
  const grup = items.filter(isGroup);

  const [buka, setBuka] = useState<string | null>(null);
  /** Grup yang terakhir dibuka: isinya tetap terlihat selama panel memudar. */
  const [isi, setIsi] = useState<string | null>(null);
  const [anak, setAnak] = useState<string | null>(null);
  const [tunjuk, setTunjuk] = useState<string | null>(null);

  const menuRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const penandaRef = useRef<HTMLSpanElement>(null);
  const jamTutup = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Pindah halaman: tutup panel.
  const [pathLama, setPathLama] = useState(pathname);
  if (pathLama !== pathname) {
    setPathLama(pathname);
    setBuka(null);
    setTunjuk(null);
  }

  const aktif =
    items.find((i) => (isGroup(i) ? isActiveGroup(pathname, i) : isActivePath(pathname, i.href)))
      ?.key ?? null;
  const sorot = tunjuk ?? buka ?? aktif;

  /* ----- penanda yang bergeser ----- */
  useLayoutEffect(() => {
    const menu = menuRef.current;
    const penanda = penandaRef.current;
    if (!menu || !penanda) return;
    const letakkan = () => {
      const el = sorot ? menu.querySelector<HTMLElement>(`[data-kunci="${sorot}"]`) : null;
      if (!el) {
        penanda.removeAttribute("data-tampak");
        penanda.removeAttribute("data-siap");
        return;
      }
      penanda.style.width = `${el.offsetWidth}px`;
      penanda.style.transform = `translateX(${el.offsetLeft}px)`;
      if (!penanda.hasAttribute("data-siap")) {
        // Muncul langsung di tempatnya; baru setelah itu boleh bergeser.
        void penanda.offsetWidth;
        penanda.setAttribute("data-siap", "");
      }
      penanda.setAttribute("data-tampak", "");
    };
    letakkan();
    // Lebar menu berubah saat font termuat atau kolom cari melebar.
    const pengamat = new ResizeObserver(letakkan);
    pengamat.observe(menu);
    return () => pengamat.disconnect();
  }, [sorot]);

  /* ----- panel bersama ----- */
  const batalTutup = () => clearTimeout(jamTutup.current);

  const tutup = useCallback(() => {
    clearTimeout(jamTutup.current);
    setBuka(null);
    setTunjuk(null);
  }, []);

  const tutupNanti = () => {
    batalTutup();
    jamTutup.current = setTimeout(tutup, JEDA_TUTUP_MS);
  };

  const tombolGrup = useCallback(
    (kunci: string | null) =>
      menuRef.current?.querySelector<HTMLElement>(`button[data-kunci="${kunci}"]`),
    [],
  );

  const tampilkan = (g: NavGroup) => {
    batalTutup();
    setTunjuk(null);
    if (buka === g.key) return;
    const panel = panelRef.current;
    const tombol = tombolGrup(g.key);
    if (panel && tombol) {
      const maks = document.documentElement.clientWidth - panel.offsetWidth - 12;
      const x = Math.max(12, Math.min(tombol.getBoundingClientRect().left - 22, maks));
      if (!buka) {
        // Dibuka dari keadaan tertutup: langsung di posisinya, tidak meluncur dari menu lain.
        panel.style.transition = "none";
        panel.style.setProperty("--x", `${x}px`);
        void panel.offsetWidth;
        panel.style.transition = "";
      }
      panel.style.setProperty("--x", `${x}px`);
    }
    setBuka(g.key);
    setIsi(g.key);
    setAnak(g.children[0].key);
  };

  const tautanPanel = () =>
    Array.from(panelRef.current?.querySelectorAll<HTMLElement>(".nav-isi[data-buka] a") ?? []);

  useEffect(() => () => clearTimeout(jamTutup.current), []);

  useEffect(() => {
    if (!buka) return;
    const diDalam = (n: EventTarget | null) =>
      n instanceof Node && (menuRef.current?.contains(n) || panelRef.current?.contains(n));
    const keluar = (e: Event) => {
      if (!diDalam(e.target)) tutup();
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Kembalikan fokus sebelum panel menjadi inert; jangan rebut fokus dari tempat lain.
      if (panelRef.current?.contains(document.activeElement)) tombolGrup(buka)?.focus();
      tutup();
    };
    document.addEventListener("pointerdown", keluar);
    document.addEventListener("focusin", keluar);
    document.addEventListener("keydown", escape);
    window.addEventListener("resize", tutup);
    return () => {
      document.removeEventListener("pointerdown", keluar);
      document.removeEventListener("focusin", keluar);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("resize", tutup);
    };
  }, [buka, tutup, tombolGrup]);

  return (
    <>
      <nav
        ref={menuRef}
        aria-label={label}
        className="nav-menu"
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") tutupNanti();
        }}
      >
        <span ref={penandaRef} className="nav-penanda" aria-hidden="true" />
        {items.map((item) => {
          const umum = {
            className: "nav-butir",
            "data-kunci": item.key,
            "data-tunjuk": sorot === item.key ? "" : undefined,
          };
          if (!isGroup(item)) {
            return (
              <Link
                key={item.key}
                {...umum}
                href={tujuan(item)}
                aria-current={aktif === item.key ? "page" : undefined}
                onPointerEnter={(e) => {
                  if (e.pointerType !== "mouse") return;
                  tutup();
                  setTunjuk(item.key);
                }}
              >
                {item.label}
              </Link>
            );
          }
          return (
            <button
              key={item.key}
              {...umum}
              type="button"
              aria-current={aktif === item.key ? "true" : undefined}
              aria-expanded={buka === item.key}
              aria-controls={ID_PANEL}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") tampilkan(item);
              }}
              onClick={(e) => {
                // Mouse sudah membuka lewat hover, jadi klik mouse tidak menutup;
                // keyboard (detail 0) dan sentuhan bekerja sebagai sakelar.
                const jenis = (e.nativeEvent as PointerEvent).pointerType;
                const sakelar =
                  e.detail === 0 ||
                  jenis === "touch" ||
                  window.matchMedia("(hover: none)").matches;
                if (buka === item.key && sakelar) tutup();
                else tampilkan(item);
              }}
              onKeyDown={(e) => {
                if (e.key !== "ArrowDown") return;
                e.preventDefault();
                tampilkan(item);
                // Setelah React memasang data-buka dan mencabut inert.
                requestAnimationFrame(() => tautanPanel()[0]?.focus());
              }}
            >
              {item.label}
              <ChevronDown aria-hidden />
            </button>
          );
        })}
      </nav>

      <div
        ref={panelRef}
        id={ID_PANEL}
        className="nav-panel"
        data-buka={buka ? "" : undefined}
        data-lenis-prevent=""
        inert={!buka}
        onPointerEnter={batalTutup}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") tutupNanti();
        }}
        onKeyDown={(e) => {
          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
          e.preventDefault();
          const semua = tautanPanel();
          const i = semua.indexOf(document.activeElement as HTMLElement);
          const langkah = e.key === "ArrowDown" ? 1 : semua.length - 1;
          semua[(i + langkah) % semua.length]?.focus();
        }}
      >
        {grup.map((g) => {
          const terbuka = isi === g.key;
          // Tanpa data (query gagal): peta dekoratif sebagai pengganti daftar.
          const pakaiPeta = !anak || !baris[anak]?.length;
          return (
            <div
              key={g.key}
              className="nav-isi"
              data-buka={terbuka ? "" : undefined}
              inert={!terbuka}
            >
              <div className="nav-daftar">
                {g.children.map((c, i) => (
                  <Link
                    key={c.key}
                    href={tujuan(c)}
                    aria-current={isActiveChild(pathname, c) ? "page" : undefined}
                    data-tunjuk={anak === c.key ? "" : undefined}
                    style={{ "--i": i } as React.CSSProperties}
                    onPointerEnter={() => setAnak(c.key)}
                    onFocus={() => setAnak(c.key)}
                    onClick={(e) => {
                      if (e.ctrlKey || e.metaKey || e.shiftKey) return; // tab/jendela baru
                      tombolGrup(g.key)?.focus({ preventScroll: true });
                      tutup();
                    }}
                  >
                    <span className="nav-ikon">
                      <NavIkon nama={c.key} />
                    </span>
                    <span>
                      <b>{c.label}</b>
                      <small>{c.keterangan}</small>
                    </span>
                  </Link>
                ))}
              </div>
              <div className="nav-pratinjau" aria-hidden="true">
                <div className="nav-kartu" data-tampak={terbuka && pakaiPeta ? "" : undefined}>
                  <PratinjauPeta
                    jalan={buka === g.key && pakaiPeta}
                    keterangan={
                      preview && anak === "potensiProfil"
                        ? t("wilayah", { n: preview.jumlahKecamatan })
                        : undefined
                    }
                  />
                </div>
                {g.children.map((c) =>
                  baris[c.key]?.length ? (
                    <div
                      key={c.key}
                      className="nav-kartu"
                      data-tampak={terbuka && anak === c.key ? "" : undefined}
                    >
                      <PratinjauDaftar
                        baris={baris[c.key]}
                        rapat={baris[c.key].length > 5 || c.key === "edukasi"}
                      />
                    </div>
                  ) : null,
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
