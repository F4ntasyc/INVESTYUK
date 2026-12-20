"use client";

import { ArrowRight, Scale, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

const KEY = "investyuk:bandingkan";
const EVENT = "investyuk:bandingkan-berubah";

function readRaw() {
  try {
    return window.localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function parse(raw: string): number[] {
  try {
    const val: unknown = JSON.parse(raw);
    return Array.isArray(val)
      ? val.filter((v): v is number => Number.isInteger(v) && v > 0).slice(0, 3)
      : [];
  } catch {
    return [];
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

export function CompareBar() {
  const t = useTranslations("listing");
  const raw = useSyncExternalStore(subscribe, readRaw, () => "[]");
  const ids = parse(raw);

  if (ids.length === 0) return null;

  function clear() {
    try {
      window.localStorage.setItem(KEY, "[]");
      window.dispatchEvent(new Event(EVENT));
    } catch {
      /* abaikan */
    }
  }

  return (
    <div
      role="region"
      aria-label={t("compareBarText", { count: ids.length })}
      className="fixed right-4 bottom-4 left-4 z-40 mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-navy/15 bg-navy px-5 py-3 text-white shadow-[0_12px_40px_rgb(11_37_69/0.35)]"
    >
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Scale aria-hidden className="size-4 text-sky" />
        {t("compareBarText", { count: ids.length })}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={clear}
          className="inline-flex min-h-touch items-center gap-1 rounded-full px-3 text-xs font-semibold text-slate-200 hover:bg-white/10"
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
