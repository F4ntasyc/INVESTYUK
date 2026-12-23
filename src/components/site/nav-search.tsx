"use client";

import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "@/i18n/navigation";
import { HasilLangsung, useCariLangsung } from "./cari-langsung";

/** Di Beranda, true setelah kolom cari hero (#hero-search) terlewat. */
function useHeroTerlewat(diBeranda: boolean) {
  const [terlewat, setTerlewat] = useState(false);

  useEffect(() => {
    if (!diBeranda) return;
    const io = new IntersectionObserver(
      ([e]) => setTerlewat(!e.isIntersecting && e.boundingClientRect.top < 200),
      { rootMargin: "-70px 0px 0px" },
    );
    // Isi halaman bisa menyusul (streaming), jadi tunggu sampai kolomnya ada.
    const pasang = () => {
      const kolom = document.getElementById("hero-search");
      if (kolom) io.observe(kolom);
      return kolom !== null;
    };
    const mo = new MutationObserver(() => {
      if (pasang()) mo.disconnect();
    });
    if (!pasang()) mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
      setTerlewat(false);
    };
  }, [diBeranda]);

  return terlewat;
}

/** Pencarian ringkas: form GET ke /peluang dengan hasil langsung saat mengetik. Halaman itu punya kolom carinya sendiri. */
export function NavSearch({ action }: { action: string }) {
  const t = useTranslations("kerangka.cari");
  const pathname = usePathname();
  const diBeranda = pathname === "/";
  const terlewat = useHeroTerlewat(diBeranda);
  const [lebar, setLebar] = useState(false);
  const wadah = useRef<HTMLElement>(null);
  const kolom = useRef<HTMLInputElement>(null);
  const { hasil, cari, bersih } = useCariLangsung();
  const tampak = !diBeranda || terlewat;

  useEffect(() => {
    if (!lebar) return;
    const luar = (e: PointerEvent) => {
      if (!wadah.current?.contains(e.target as Node)) setLebar(false);
    };
    document.addEventListener("pointerdown", luar);
    return () => document.removeEventListener("pointerdown", luar);
  }, [lebar]);

  if (pathname === "/peluang") return null;

  return (
    <search
      ref={wadah}
      className="nav-cari"
      data-tampak={tampak ? "" : undefined}
      data-lebar={tampak && lebar ? "" : undefined}
      inert={!tampak}
      onBlur={(e) => {
        const el = e.currentTarget;
        if (!el.contains(e.relatedTarget) && !el.matches(":hover")) setLebar(false);
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !kolom.current) return;
        kolom.current.value = "";
        kolom.current.blur();
        bersih();
        setLebar(false);
      }}
    >
      <form
        action={action}
        method="get"
        onSubmit={(e) => {
          if (kolom.current?.value.trim()) return;
          e.preventDefault();
          kolom.current?.focus();
        }}
      >
        <button type="submit" aria-label={t("label")}>
          <Search aria-hidden />
        </button>
        <input
          ref={kolom}
          type="search"
          name="q"
          maxLength={100}
          autoComplete="off"
          aria-label={t("label")}
          placeholder={t("placeholder")}
          onFocus={() => setLebar(true)}
          onChange={(e) => cari(e.target.value)}
        />
        <HasilLangsung
          hasil={hasil}
          buka={tampak && lebar}
          onPilih={() => {
            if (kolom.current) kolom.current.value = "";
            bersih();
            setLebar(false);
          }}
        />
      </form>
    </search>
  );
}
