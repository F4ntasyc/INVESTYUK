"use client";

import { Loader2, LogIn } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link } from "@/i18n/navigation";
import { loginAction, type LoginState } from "@/lib/actions/auth";

export function LoginForm({ next }: { next?: string }) {
  const t = useTranslations("auth");
  const locale = useLocale();
  const [state, formAction, pending] = useActionState<LoginState, FormData>(loginAction, {});

  const errorText = state.error
    ? state.error === "rateLimited"
      ? t("errorRateLimited", { minutes: Math.max(1, Math.ceil((state.retryAfterSec ?? 60) / 60)) })
      : t(state.error === "inactive" ? "errorInactive" : "errorInvalid")
    : null;

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="locale" value={locale} />
      {next ? <input type="hidden" name="next" value={next} /> : null}

      {errorText ? (
        <p role="alert" className="rounded-xl bg-tint-pink px-4 py-3 text-sm font-medium text-icon-pink">
          {errorText}
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="email" className="text-sm font-semibold text-navy">
          {t("email")}
        </Label>
        <Input id="email" name="email" type="email" autoComplete="email" required maxLength={190} />
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="password" className="text-sm font-semibold text-navy">
            {t("password")}
          </Label>
          <Link href="/lupa-password" className="text-sm font-medium text-blue hover:underline">
            {t("forgot")}
          </Link>
        </div>
        <Input id="password" name="password" type="password" autoComplete="current-password" required maxLength={200} />
      </div>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" /> : <LogIn aria-hidden />}
        {pending ? t("loginPending") : t("loginSubmit")}
      </Button>
      <p className="text-center text-sm text-text-2">
        {t("noAccount")}{" "}
        <Link href="/daftar" className="font-semibold text-blue hover:underline">
          {t("registerLink")}
        </Link>
      </p>
    </form>
  );
}
