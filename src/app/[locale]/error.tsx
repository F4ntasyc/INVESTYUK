"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { container } from "@/components/site/container";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("content.errors");

  useEffect(() => {
    console.error("[app-error]", error);
  }, [error]);

  return (
    <div className={`${container} flex flex-col items-start gap-5 py-20 sm:py-28`}>
      <span className="flex size-14 items-center justify-center rounded-2xl bg-tint-pink text-icon-pink">
        <AlertTriangle aria-hidden className="size-7" />
      </span>
      <h1 className="text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
        {t("errorTitle")}
      </h1>
      <p className="max-w-xl text-base leading-relaxed text-text-2">{t("errorBody")}</p>
      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={reset}>
          <RotateCcw aria-hidden />
          {t("retry")}
        </Button>
        <Button asChild variant="outline">
          <Link href="/">{t("backHome")}</Link>
        </Button>
      </div>
    </div>
  );
}
