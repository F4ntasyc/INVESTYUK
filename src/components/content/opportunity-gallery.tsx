"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { isSvg } from "@/components/site/container";
import { cn } from "cn";

export function OpportunityGallery({
  images,
}: {
  images: { id: number; url: string; alt: string }[];
}) {
  const t = useTranslations("content.detail");
  const [active, setActive] = useState(0);
  const current = images[active] ?? images[0];

  if (!current) return null;

  return (
    <div aria-label={t("galleryLabel")} className="space-y-3">
      <div className="relative aspect-[16/9] overflow-hidden rounded-card border border-border bg-section">
        <Image
          src={current.url}
          alt={current.alt}
          fill
          priority
          sizes="(min-width: 1024px) 60vw, 100vw"
          className="object-cover"
          unoptimized={isSvg(current.url) || current.url.startsWith("/api/uploads/")}
        />
      </div>

      {images.length > 1 ? (
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {images.map((img, idx) => (
            <button
              key={img.id || idx}
              type="button"
              onClick={() => setActive(idx)}
              aria-label={t("galleryThumb", { index: idx + 1 })}
              aria-current={idx === active ? "true" : undefined}
              className={cn(
                "relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all focus-visible:ring-3 focus-visible:ring-ring",
                idx === active ? "border-blue" : "border-transparent opacity-75 hover:opacity-100",
              )}
            >
              <Image
                src={img.url}
                alt={img.alt}
                fill
                sizes="120px"
                className="object-cover"
                unoptimized={isSvg(img.url) || img.url.startsWith("/api/uploads/")}
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
