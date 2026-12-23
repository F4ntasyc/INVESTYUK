"use client";

import { useEffect, useRef } from "react";
import { useBolehGerak } from "./pakai-terlihat";

const LANGKAH_MS = 1900;

/** Daftar yang anaknya diberi `data-naik` bergantian selama terlihat dan tidak ditunjuk. */
export function Bergiliran({ className, children }: { className: string; children: React.ReactNode }) {
  const daftar = useRef<HTMLUListElement>(null);
  const giliran = useRef(-1);
  const boleh = useBolehGerak(daftar);

  useEffect(() => {
    const el = daftar.current;
    if (!boleh || !el) return;
    const turunkan = () => el.querySelector("[data-naik]")?.removeAttribute("data-naik");
    const langkah = () => {
      turunkan();
      if (el.matches(":hover") || el.children.length === 0) return;
      giliran.current = (giliran.current + 1) % el.children.length;
      el.children[giliran.current].setAttribute("data-naik", "");
    };
    langkah();
    const jam = setInterval(langkah, LANGKAH_MS);
    return () => {
      clearInterval(jam);
      turunkan();
    };
  }, [boleh]);

  return (
    <ul ref={daftar} className={className}>
      {children}
    </ul>
  );
}
