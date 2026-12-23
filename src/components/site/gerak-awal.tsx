"use client";

import { useLayoutEffect } from "react";
import { KUNCI_GERAK, pasangAtributGerak } from "./gerak";

const skrip = `try{if(localStorage.getItem("${KUNCI_GERAK}")==="mati")document.documentElement.dataset.gerak="mati"}catch(e){}`;

/**
 * Memasang data-gerak di <html> sebelum paint pertama (skrip sebaris), lalu
 * memasangnya lagi bila React membuat ulang atribut <html>, mis. saat ganti bahasa.
 * Pola: node_modules/next/dist/docs/01-app/02-guides/preventing-flash-before-hydration.md
 */
export function GerakAwal() {
  useLayoutEffect(pasangAtributGerak);

  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: skrip }}
    />
  );
}
