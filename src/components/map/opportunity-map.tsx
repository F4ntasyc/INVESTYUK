"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import type { MapMarkerItem } from "./opportunity-map-inner";

export type { MapMarkerItem };

const DynamicMap = dynamic(() => import("./opportunity-map-inner"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-card bg-section text-sm text-text-2">
      …
    </div>
  ),
});

export function OpportunityMap({
  markers,
  height = "26rem",
  singleMarker = false,
}: {
  markers: MapMarkerItem[];
  height?: string;
  singleMarker?: boolean;
}) {
  const t = useTranslations("map");

  if (markers.length === 0) {
    return (
      <div
        style={{ height }}
        className="flex items-center justify-center rounded-card border border-dashed border-border bg-section px-6 text-center text-sm text-text-2"
      >
        {t("empty")}
      </div>
    );
  }

  return (
    <div role="region" aria-label={t("regionLabel")} className="space-y-2">
      <div style={{ height }} className="overflow-hidden rounded-card border border-border">
        <DynamicMap
          markers={markers}
          height={height}
          singleMarker={singleMarker}
          viewDetailLabel={t("viewDetail")}
        />
      </div>
      {singleMarker ? <p className="text-xs text-text-2">{t("singleNote")}</p> : null}
    </div>
  );
}
