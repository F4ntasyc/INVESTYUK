"use client";

import { Check, Plus, Scale } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { cn } from "cn";
import { bacaBanding, MAKS_BANDING, simpanBanding, usePilihanBanding } from "./pilihan-banding";

export function CompareButton({
  id,
  varian = "teks",
  judul,
}: {
  id: number;
  /**
   * "ikon": tombol persegi tanpa teks (kartu); `judul` peluang masuk ke labelnya.
   * "kotak": tombol bergaris dengan ikon dan teks (halaman detail).
   */
  varian?: "teks" | "ikon" | "kotak";
  judul?: string;
}) {
  const t = useTranslations("peluang.card");
  const selected = usePilihanBanding().includes(id);
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function announce(text: string) {
    setMessage(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), 4000);
  }

  function toggle() {
    const current = bacaBanding();
    let next: number[];
    if (current.includes(id)) {
      next = current.filter((v) => v !== id);
    } else if (current.length >= MAKS_BANDING) {
      announce(t("compareFull"));
      return;
    } else {
      next = [...current, id];
    }
    if (!simpanBanding(next)) announce(t("compareError"));
    else
      announce(
        next.includes(id) ? t("compareAdded", { count: next.length }) : t("compareRemoved"),
      );
  }

  if (varian !== "teks") {
    const kotak = varian === "kotak";
    return (
      <div className="relative">
        <button
          type="button"
          onClick={toggle}
          aria-pressed={selected}
          aria-label={kotak ? undefined : judul ? `${t("compare")}: ${judul}` : t("compare")}
          className={kotak ? "tombol-kotak" : "kartu-ikon"}
        >
          <Scale aria-hidden />
          {kotak ? t(selected ? "compareOn" : "compare") : null}
        </button>
        <p role="status" className="kartu-pesan">
          {message}
        </p>
      </div>
    );
  }

  return (
    <div className="relative z-10 flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={selected}
        className={cn(
          "inline-flex min-h-touch items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition-colors",
          selected
            ? "bg-tint-blue text-icon-blue hover:bg-tint-blue/70"
            : "text-blue hover:bg-accent",
        )}
      >
        {selected ? (
          <Check aria-hidden className="size-4" />
        ) : (
          <Plus aria-hidden className="size-4" />
        )}
        {selected ? t("compareOn") : t("compare")}
      </button>
      <p role="status" className="min-h-5 px-3 text-[0.8125rem] text-text-2">
        {message}
      </p>
    </div>
  );
}
