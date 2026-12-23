"use client";

import { useRef } from "react";
import { useBolehGerak } from "./pakai-terlihat";

/** Daftar yang animasi CSS-nya hanya berjalan selama terlihat (`data-jalan`). */
export function JedaLuarLayar({
  className,
  children,
}: {
  className: string;
  children: React.ReactNode;
}) {
  const daftar = useRef<HTMLUListElement>(null);
  const jalan = useBolehGerak(daftar, 0.1);
  return (
    <ul ref={daftar} className={className} data-jalan={jalan ? "" : undefined}>
      {children}
    </ul>
  );
}
