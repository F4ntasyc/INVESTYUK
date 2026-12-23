"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

/**
 * Header fixed (bukan sticky: sticky membuat halaman melompat saat mengetik di
 * kolom cari navbar). Batang menyusut setelah halaman digulir; ruangnya di <main> tetap.
 */
export function HeaderShell({ children }: { children: React.ReactNode }) {
  const scrolled = useSyncExternalStore(
    subscribe,
    () => window.scrollY > 24,
    () => false,
  );

  return (
    <header className="nav-kepala" data-ringkas={scrolled ? "" : undefined}>
      <div className="nav-batang">{children}</div>
    </header>
  );
}
