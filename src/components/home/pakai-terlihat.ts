"use client";

import { useEffect, useState, type RefObject } from "react";
import { useGerak } from "@/components/site/gerak";

/** true selama elemen terlihat di layar, tabnya aktif, dan animasi tidak dimatikan. */
export function useBolehGerak(ref: RefObject<Element | null>, ambang = 0.3): boolean {
  const gerak = useGerak();
  const [terlihat, setTerlihat] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let diLayar = false;
    const cocokkan = () => setTerlihat(diLayar && !document.hidden);
    const io = new IntersectionObserver(
      ([e]) => {
        diLayar = e.isIntersecting;
        cocokkan();
      },
      { threshold: ambang },
    );
    io.observe(el);
    document.addEventListener("visibilitychange", cocokkan);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", cocokkan);
    };
  }, [ref, ambang]);

  return terlihat && gerak === "nyala";
}
