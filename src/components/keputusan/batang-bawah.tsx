"use client";

import { useEffect, useState } from "react";

/**
 * Batang di bawah layar HP yang muncul setelah tombol utama (`setelah` = id-nya) terlewat ke
 * atas. data-batang di <html> menaikkan CompareBar dan memberi ruang di bawah footer.
 */
export function BatangBawah({
  setelah,
  children,
}: {
  setelah: string;
  children: React.ReactNode;
}) {
  const [tampil, setTampil] = useState(false);

  useEffect(() => {
    const el = document.getElementById(setelah);
    if (!el) return;
    // Batas bawah dibuat sangat jauh: satu-satunya cara keluar adalah terlewat ke atas.
    const io = new IntersectionObserver(([e]) => setTampil(!e.isIntersecting), {
      rootMargin: "-70px 0px 100000px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [setelah]);

  useEffect(() => {
    const html = document.documentElement;
    html.toggleAttribute("data-batang", tampil);
    return () => html.removeAttribute("data-batang");
  }, [tampil]);

  return (
    <div className="batang-bawah" data-tampil={tampil ? "" : undefined} inert={!tampil}>
      {children}
    </div>
  );
}
