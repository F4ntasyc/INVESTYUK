"use client";

import { CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link } from "@/i18n/navigation";
import { resetPasswordAction, type ResetState } from "@/lib/actions/auth";

export function ResetForm({ token }: { token: string }) {
  const t = useTranslations("auth");
  const [state, formAction, pending] = useActionState<ResetState, FormData>(
    resetPasswordAction,
    { status: "idle" },
  );

  if (state.status === "ok") {
    return (
      <div role="status" className="space-y-4">
        <div className="flex items-start gap-3 rounded-2xl bg-tint-green/60 p-4 text-navy">
          <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0 text-icon-green" />
          <div>
            <h2 className="font-bold">{t("resetSuccessTitle")}</h2>
            <p className="mt-1 text-sm leading-relaxed">{t("resetSuccessBody")}</p>
          </div>
        </div>
        <Button asChild className="w-full">
          <Link href="/masuk">{t("loginLink")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      <input type="hidden" name="token" value={token} />

      {state.status === "invalidToken" ? (
        <div role="alert" className="space-y-2 rounded-xl bg-tint-pink px-4 py-3 text-sm font-medium text-icon-pink">
          <p>{t("resetInvalidToken")}</p>
          <Link href="/lupa-password" className="inline-block underline">
            {t("resetRequestAgain")}
          </Link>
        </div>
      ) : null}
      {state.status === "rateLimited" ? (
        <p role="alert" className="rounded-xl bg-tint-pink px-4 py-3 text-sm font-medium text-icon-pink">
          {t("errorRateLimited", {
            minutes: Math.max(1, Math.ceil(state.retryAfterSec / 60)),
          })}
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="reset-password" className="text-sm font-semibold text-navy">
          {t("account.newPassword")}
        </Label>
        <Input
          id="reset-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          maxLength={200}
          aria-invalid={state.status === "error" && state.field === "password" ? true : undefined}
        />
        <p className="text-[13px] text-text-2">{t("passwordHint")}</p>
        {state.status === "error" && state.field === "password" ? (
          <p className="text-[13px] font-medium text-destructive">{t("registerErrors.password")}</p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="reset-confirm" className="text-sm font-semibold text-navy">
          {t("confirmPassword")}
        </Label>
        <Input
          id="reset-confirm"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          maxLength={200}
          aria-invalid={state.status === "error" && state.field === "confirmPassword" ? true : undefined}
        />
        {state.status === "error" && state.field === "confirmPassword" ? (
          <p className="text-[13px] font-medium text-destructive">{t("registerErrors.confirm")}</p>
        ) : null}
      </div>

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? (
          <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" />
        ) : (
          <KeyRound aria-hidden />
        )}
        {pending ? t("resetPending") : t("resetSubmit")}
      </Button>
    </form>
  );
}
