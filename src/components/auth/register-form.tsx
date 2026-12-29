"use client";

import { CheckCircle2, Loader2, UserPlus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link } from "@/i18n/navigation";
import { registerAction, type RegisterState } from "@/lib/actions/auth";

export function RegisterForm() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const [state, formAction, pending] = useActionState<RegisterState, FormData>(
    registerAction,
    { status: "idle" },
  );

  if (state.status === "ok") {
    return (
      <div role="status" className="space-y-4">
        <div className="flex items-start gap-3 rounded-2xl bg-tint-green/60 p-4 text-navy">
          <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0 text-icon-green" />
          <div>
            <h2 className="font-bold">{t("registerSuccessTitle")}</h2>
            <p className="mt-1 text-sm leading-relaxed">{t("registerSuccessBody")}</p>
          </div>
        </div>
        <Button asChild className="w-full">
          <Link href="/masuk">{t("loginLink")}</Link>
        </Button>
      </div>
    );
  }

  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      <input type="hidden" name="locale" value={locale} />

      {state.status === "rateLimited" ? (
        <p role="alert" className="rounded-xl bg-tint-pink px-4 py-3 text-sm font-medium text-icon-pink">
          {t("errorRateLimited", {
            minutes: Math.max(1, Math.ceil(state.retryAfterSec / 60)),
          })}
        </p>
      ) : null}
      {state.status === "error" && state.generic ? (
        <p role="alert" className="rounded-xl bg-tint-pink px-4 py-3 text-sm font-medium text-icon-pink">
          {t("registerErrors.generic")}
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="reg-name" className="text-sm font-semibold text-navy">
          {t("name")}
        </Label>
        <Input
          id="reg-name"
          name="name"
          type="text"
          autoComplete="name"
          required
          maxLength={100}
          aria-invalid={fieldErrors?.name ? true : undefined}
        />
        {fieldErrors?.name ? (
          <p className="text-[13px] font-medium text-destructive">{t("registerErrors.name")}</p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="reg-email" className="text-sm font-semibold text-navy">
          {t("email")}
        </Label>
        <Input
          id="reg-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={190}
          aria-invalid={fieldErrors?.email ? true : undefined}
        />
        {fieldErrors?.email ? (
          <p className="text-[13px] font-medium text-destructive">{t("registerErrors.email")}</p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="reg-password" className="text-sm font-semibold text-navy">
          {t("password")}
        </Label>
        <Input
          id="reg-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          maxLength={200}
          aria-invalid={fieldErrors?.password ? true : undefined}
          aria-describedby="reg-password-hint"
        />
        <p id="reg-password-hint" className="text-[13px] text-text-2">
          {t("passwordHint")}
        </p>
        {fieldErrors?.password ? (
          <p className="text-[13px] font-medium text-destructive">{t("registerErrors.password")}</p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="reg-confirm" className="text-sm font-semibold text-navy">
          {t("confirmPassword")}
        </Label>
        <Input
          id="reg-confirm"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          maxLength={200}
          aria-invalid={fieldErrors?.confirmPassword ? true : undefined}
        />
        {fieldErrors?.confirmPassword ? (
          <p className="text-[13px] font-medium text-destructive">{t("registerErrors.confirm")}</p>
        ) : null}
      </div>

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? (
          <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" />
        ) : (
          <UserPlus aria-hidden />
        )}
        {pending ? t("registerPending") : t("registerSubmit")}
      </Button>

      <p className="text-center text-sm text-text-2">
        {t("hasAccount")}{" "}
        <Link href="/masuk" className="font-semibold text-blue hover:underline">
          {t("loginLink")}
        </Link>
      </p>
    </form>
  );
}
