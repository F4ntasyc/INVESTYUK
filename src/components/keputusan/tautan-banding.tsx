"use client";

import type { ComponentProps } from "react";
import { simpanBanding } from "@/components/site/pilihan-banding";
import { Link } from "@/i18n/navigation";

/** Tautan ke /bandingkan yang sekaligus menjadikan `ids` pilihan bandingkan di browser ini. */
export function TautanBanding({
  ids,
  ...sisa
}: Omit<ComponentProps<typeof Link>, "href" | "onClick" | "prefetch"> & { ids: number[] }) {
  return (
    <Link
      {...sisa}
      href={ids.length ? { pathname: "/bandingkan", query: { ids: ids.join(",") } } : "/bandingkan"}
      prefetch={false}
      onClick={() => simpanBanding(ids)}
    />
  );
}
