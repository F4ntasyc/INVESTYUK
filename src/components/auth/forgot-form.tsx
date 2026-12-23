"use client";

import { CheckCircle2, Loader2, Mail } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link } from "@/i18n/navigation";
import { forgotPasswordAction, type ForgotState } from "@/lib/actions/auth";

export function ForgotForm() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const [state, formAction, pending] = useActionState<ForgotState, FormData>(
    forgotPasswordAction,
    { status: "idle" },
  );

  if (state.status === "ok") {
    return (
      <div role="status" className="space-y-4">
        <div className="flex items-start gap-3 rounded-2xl bg-tint-green/60 p-4 text-navy">
          <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0 text-icon-green" />
          <div>
            <h2 className="font-bold">{t("forgotSuccessTitle")}</h2>
            <p className="mt-1 text-sm leading-relaxed">{t("forgotSuccessBody")}</p>
          </div>
        </div>
        <Button asChild variant="outline" className="w-full">
          <Link href="/masuk">{t("loginLink")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      <input type="hidden" name="locale" value={locale} />

      {state.status === "invalid" ? (
        <p role="alert" className="rounded-xl bg-tint-pink px-4 py-3 text-sm font-medium text-icon-pink">
          {t("registerErrors.email")}
        </p>
      ) : null}
      {state.status === "rateLimited" ? (
        <p role="alert" className="rounded-xl bg-tint-pink px-4 py-3 text-sm font-medium text-icon-pink">
          {t("errorRateLimited", {
            minutes: Math.max(1, Math.ceil(state.retryAfterSec / 60)),
          })}
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="forgot-email" className="text-sm font-semibold text-navy">
          {t("email")}
        </Label>
        <Input id="forgot-email" name="email" type="email" autoComplete="email" required maxLength={190} />
      </div>

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? (
          <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" />
        ) : (
          <Mail aria-hidden />
        )}
        {pending ? t("forgotPending") : t("forgotSubmit")}
      </Button>

      <p className="text-center text-sm text-text-2">
        <Link href="/masuk" className="font-semibold text-blue hover:underline">
          {t("loginLink")}
        </Link>
      </p>
    </form>
  );
}
