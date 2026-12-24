"use client";

import { useEffect, useRef } from "react";

/**
 * Daftar yang garisnya tumbuh sekali saat pertama terlihat. Garis hanya disembunyikan selama
 * daftar masih di luar layar, jadi tanpa JavaScript semuanya tetap tampil.
 */
export function TumbuhSaatTampak({
  className,
  children,
}: {
  className: string;
  children: React.ReactNode;
}) {
  const daftar = useRef<HTMLDListElement>(null);

  useEffect(() => {
    const el = daftar.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) {
          el.dataset.tumbuh = "belum";
          return;
        }
        if (el.dataset.tumbuh) el.dataset.tumbuh = "jalan";
        io.disconnect();
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      delete el.dataset.tumbuh;
    };
  }, []);

  return (
    <dl ref={daftar} className={className}>
      {children}
    </dl>
  );
}
