"use client";

import { ArrowRight, Scale, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { simpanBanding, usePilihanBanding } from "@/components/site/pilihan-banding";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export function CompareBar() {
  const t = useTranslations("listing");
  const ids = usePilihanBanding();

  if (ids.length === 0) return null;

  return (
    <div
      role="region"
      aria-label={t("compareBarText", { count: ids.length })}
      className="batang-banding fixed right-4 bottom-[var(--bawah-banding,1rem)] left-4 z-40 mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-navy/15 bg-navy px-5 py-3 text-white shadow-[0_12px_40px_rgb(11_37_69/0.35)]"
    >
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Scale aria-hidden className="size-4 text-sky" />
        {t("compareBarText", { count: ids.length })}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => simpanBanding([])}
          className="inline-flex min-h-touch items-center gap-1 rounded-full px-3 text-[13px] font-semibold text-slate-200 hover:bg-white/10"
        >
          <Trash2 aria-hidden className="size-3.5" />
          {t("compareBarClear")}
        </button>
        <Button asChild size="sm" className="bg-blue text-white hover:bg-blue/90">
          <Link href={{ pathname: "/bandingkan", query: { ids: ids.join(",") } }}>
            {t("compareBarCta")}
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
