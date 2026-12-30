"use client";

import { LayoutDashboard, LogOut, User } from "lucide-react";
import { useLocale } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { logoutAction } from "@/lib/actions/auth";
import { hapusIsian } from "@/lib/inquiry/simpanan-isian";
import type { Role } from "@/generated/prisma/client";
import { LocaleSwitcher } from "./locale-switcher";
import { NavIkon } from "./nav-ikon";
import {
  isActiveChild,
  isActivePath,
  isGroup,
  tujuan,
  type NavItem,
  type NavLink,
} from "./nav-items";
import { PetaKabupaten } from "./peta-kabupaten";

type Props = {
  items: NavItem[];
  labels: {
    open: string;
    close: string;
    nav: string;
    language: string;
    track: string;
    login: string;
    account: string;
    dashboard: string;
    logout: string;
  };
  localeNames: Record<Locale, string>;
  user: { name: string; email: string; role: Role } | null;
};

const ID_LEMBAR = "nav-lembar";
// Isi halaman di luar header, dibuat inert selama menu terbuka.
const DI_LUAR = 'a[href="#main"], #main, .kaki';

function bisaDifokus(akar: HTMLElement) {
  return Array.from(
    akar.querySelectorAll<HTMLElement>("a[href], button, input:not([type=hidden])"),
  ).filter(
    (el) =>
      !el.closest("[inert]") &&
      el.getClientRects().length > 0 &&
      getComputedStyle(el).visibility !== "hidden",
  );
}

/**
 * Burger + lembar menu penuh di bawah 1121px. Batang navbar tetap terlihat dan ikut
 * dalam jebakan fokus (burger = tombol tutup), jadi tidak memakai Sheet Radix.
 */
export function MobileNav({ items, labels, localeNames, user }: Props) {
  const pathname = usePathname();
  const locale = useLocale();
  const isStaff = user?.role === "ADMIN" || user?.role === "DINAS";
  const [buka, setBuka] = useState(false);
  const burger = useRef<HTMLButtonElement>(null);
  const tutup = () => setBuka(false);

  // Pindah halaman: tutup.
  const [pathLama, setPathLama] = useState(pathname);
  if (pathLama !== pathname) {
    setPathLama(pathname);
    setBuka(false);
  }

  useEffect(() => {
    const kepala = burger.current?.closest("header");
    if (!buka || !kepala) return;
    const html = document.documentElement;

    // Kunci scroll; lebar bilah scroll diganti padding supaya batang tidak bergeser.
    html.style.setProperty(
      "--removed-body-scroll-bar-size",
      `${window.innerWidth - html.clientWidth}px`,
    );
    html.dataset.terkunci = "";
    const luar = Array.from(document.querySelectorAll<HTMLElement>(DI_LUAR));
    luar.forEach((el) => (el.inert = true));

    const tombol = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) {
        // Escape di kolom cari hanya menutup kolom cari.
        if ((e.target as HTMLElement).closest?.("search")) return;
        setBuka(false);
        burger.current?.focus();
        return;
      }
      if (e.key !== "Tab") return;
      const semua = bisaDifokus(kepala);
      const awal = semua[0];
      const akhir = semua[semua.length - 1];
      const kini = document.activeElement;
      if (!kepala.contains(kini) || (!e.shiftKey && kini === akhir)) {
        e.preventDefault();
        awal?.focus();
      } else if (e.shiftKey && kini === awal) {
        e.preventDefault();
        akhir?.focus();
      }
    };
    const layar = window.matchMedia("(width >= 1121px)");
    const melebar = () => {
      if (layar.matches) setBuka(false);
    };
    document.addEventListener("keydown", tombol);
    layar.addEventListener("change", melebar);

    return () => {
      document.removeEventListener("keydown", tombol);
      layar.removeEventListener("change", melebar);
      luar.forEach((el) => (el.inert = false));
      delete html.dataset.terkunci;
      html.style.removeProperty("--removed-body-scroll-bar-size");
    };
  }, [buka]);

  const tautan = (item: NavLink, aktif: boolean, anak = false) => (
    <Link
      key={item.key}
      href={tujuan(item)}
      aria-current={aktif ? "page" : undefined}
      className={anak ? undefined : "nav-utama"}
      onClick={tutup}
    >
      {anak ? <NavIkon nama={item.key} /> : null}
      {item.labelPanjang ?? item.label}
    </Link>
  );

  return (
    <>
      <button
        ref={burger}
        type="button"
        className="nav-burger"
        aria-label={buka ? labels.close : labels.open}
        aria-expanded={buka}
        aria-controls={ID_LEMBAR}
        onClick={() => setBuka(!buka)}
      >
        <i />
        <i />
      </button>

      <div
        id={ID_LEMBAR}
        className="nav-lembar"
        data-buka={buka ? "" : undefined}
        data-lenis-prevent=""
        inert={!buka}
      >
        <nav aria-label={labels.nav} className="nav-lembar-isi">
          {items.map((item) =>
            isGroup(item) ? (
              <div key={item.key} className="nav-lembar-grup">
                <h2>{item.label}</h2>
                {item.children.map((c) => tautan(c, isActiveChild(pathname, c), true))}
              </div>
            ) : (
              tautan(item, isActivePath(pathname, item.href))
            ),
          )}

          <div className="nav-lembar-bahasa">
            <span>{labels.language}</span>
            <LocaleSwitcher names={localeNames} />
          </div>

          <div className="nav-lembar-aksi">
            {user ? (
              <>
                <p>{user.name || user.email}</p>
                {isStaff ? (
                  <Link href="/dashboard" className="nav-tombol" data-utama="" onClick={tutup}>
                    <LayoutDashboard aria-hidden />
                    {labels.dashboard}
                  </Link>
                ) : null}
                <Link href="/akun" className="nav-tombol" data-garis="" onClick={tutup}>
                  <User aria-hidden />
                  {labels.account}
                </Link>
              </>
            ) : (
              <Link href="/masuk" className="nav-tombol" data-utama="" onClick={tutup}>
                {labels.login}
              </Link>
            )}
            <Link href="/lacak" className="nav-tombol" data-garis="" onClick={tutup}>
              {labels.track}
            </Link>
            {user ? (
              <form
                action={logoutAction}
                onSubmit={() => {
                  hapusIsian();
                  tutup();
                }}
              >
                <input type="hidden" name="locale" value={locale} />
                <button type="submit" className="nav-tombol" data-keluar="">
                  <LogOut aria-hidden />
                  {labels.logout}
                </button>
              </form>
            ) : null}
          </div>
        </nav>
        <div className="nav-lembar-peta">
          <PetaKabupaten />
        </div>
      </div>
    </>
  );
}
