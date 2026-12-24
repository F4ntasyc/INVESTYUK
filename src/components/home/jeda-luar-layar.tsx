"use client";

import { useRef } from "react";
import { useBolehGerak } from "./pakai-terlihat";

/** Daftar atau wadah yang animasi CSS-nya hanya berjalan selama terlihat (`data-jalan`). */
export function JedaLuarLayar({
  className,
  children,
  sebagai = "ul",
}: {
  className: string;
  sebagai?: "ul" | "div";
  children: React.ReactNode;
}) {
  const daftar = useRef<HTMLUListElement>(null);
  const jalan = useBolehGerak(daftar, 0.1);
  // Kedua elemen berperilaku sama di sini; tipenya cukup salah satu.
  const Wadah = sebagai as "ul";
  return (
    <Wadah ref={daftar} className={className} data-jalan={jalan ? "" : undefined}>
      {children}
    </Wadah>
  );
}
