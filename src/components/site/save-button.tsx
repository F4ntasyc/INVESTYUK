"use client";

import { Bookmark } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState, useSyncExternalStore, useTransition } from "react";
import { cn } from "cn";
import { toggleSavedAction } from "@/lib/actions/saved";

const KEY = "investyuk:saved";
const EVENT = "investyuk:saved-changed";
const MAX = 100;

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
      ? val.filter((v): v is number => Number.isInteger(v) && v > 0).slice(0, MAX)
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

export function SaveButton({
  opportunityId,
  initialSaved = false,
  isLoggedIn = false,
  className,
  varian = "teks",
  judul,
}: {
  opportunityId: number;
  initialSaved?: boolean;
  isLoggedIn?: boolean;
  className?: string;
  /** "ikon": tombol persegi tanpa teks (kartu Beranda); `judul` peluang masuk ke labelnya. */
  varian?: "teks" | "ikon";
  judul?: string;
}) {
  const t = useTranslations("content.save");
  const guestRaw = useSyncExternalStore(subscribe, readRaw, () => "[]");
  const guestIds = parse(guestRaw);
  const [serverSaved, setServerSaved] = useState(initialSaved);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const saved = isLoggedIn ? serverSaved : guestIds.includes(opportunityId);

  function announce(text: string) {
    setMessage(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), 4000);
  }

  function handleClick() {
    if (isLoggedIn) {
      const nextOptimistic = !serverSaved;
      setServerSaved(nextOptimistic);
      startTransition(async () => {
        const res = await toggleSavedAction(opportunityId);
        if (!res.ok) {
          setServerSaved(!nextOptimistic);
          announce(t("error"));
        } else {
          setServerSaved(res.saved);
          announce(res.saved ? t("added") : t("removed"));
        }
      });
      return;
    }

    const current = parse(readRaw());
    const next = current.includes(opportunityId)
      ? current.filter((v) => v !== opportunityId)
      : [...current, opportunityId].slice(-MAX);
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(EVENT));
      announce(
        next.includes(opportunityId)
          ? `${t("added")} ${t("guestNote")}`
          : t("removed"),
      );
    } catch {
      announce(t("error"));
    }
  }

  if (varian === "ikon") {
    return (
      <div className={cn("relative", className)}>
        <button
          type="button"
          onClick={handleClick}
          disabled={pending}
          aria-pressed={saved}
          aria-label={judul ? `${t("save")}: ${judul}` : t("save")}
          className="kartu-ikon"
        >
          <Bookmark aria-hidden className={cn(saved && "fill-current")} />
        </button>
        <p role="status" className="kartu-pesan">
          {message}
        </p>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        aria-pressed={saved}
        className={cn(
          "inline-flex min-h-touch items-center justify-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors",
          saved
            ? "border-blue bg-tint-blue text-icon-blue hover:bg-tint-blue/80"
            : "border-border bg-white text-navy hover:bg-accent",
        )}
      >
        <Bookmark aria-hidden className={cn("size-4", saved && "fill-current")} />
        {saved ? t("saved") : t("save")}
      </button>
      {message ? (
        <p role="status" className="text-xs text-text-2">
          {message}
        </p>
      ) : null}
    </div>
  );
}
