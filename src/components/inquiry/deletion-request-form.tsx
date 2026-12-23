"use client";

import { CheckCircle2, Loader2, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  submitDeletionRequestAction,
  type DeletionRequestState,
} from "@/lib/actions/inquiry";

export function DeletionRequestForm() {
  const t = useTranslations("legal.privacy.deletion");
  const [state, formAction, pending] = useActionState<DeletionRequestState, FormData>(
    submitDeletionRequestAction,
    { status: "idle" },
  );

  if (state.status === "ok") {
    return (
      <div
        role="status"
        className="flex items-start gap-3 rounded-2xl border border-tint-green bg-tint-green/50 p-5 text-navy"
      >
        <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0 text-icon-green" />
        <div>
          <h3 className="font-bold">{t("successTitle")}</h3>
          <p className="mt-1 text-sm leading-relaxed">{t("successBody")}</p>
        </div>
      </div>
    );
  }

  return (
    <form
      action={formAction}
      noValidate
      className="flex flex-col gap-4 rounded-2xl border border-border bg-section p-5 sm:p-6"
    >
      {state.status === "invalid" ? (
        <p role="alert" className="rounded-xl bg-tint-pink px-4 py-3 text-sm font-medium text-icon-pink">
          {t("errorInvalid")}
        </p>
      ) : null}
      {state.status === "rateLimited" ? (
        <p role="alert" className="rounded-xl bg-tint-pink px-4 py-3 text-sm font-medium text-icon-pink">
          {t("errorRateLimited", {
            minutes: Math.max(1, Math.ceil(state.retryAfterSec / 60)),
          })}
        </p>
      ) : null}
      {state.status === "error" ? (
        <p role="alert" className="rounded-xl bg-tint-pink px-4 py-3 text-sm font-medium text-icon-pink">
          {t("errorGeneric")}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="del-email" className="text-sm font-semibold text-navy">
            {t("emailLabel")} <span className="text-destructive">*</span>
          </Label>
          <Input
            id="del-email"
            name="email"
            type="email"
            required
            maxLength={190}
            placeholder={t("emailPlaceholder")}
            className="bg-white"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="del-code" className="text-sm font-semibold text-navy">
            {t("codeLabel")} <span className="font-normal text-text-2">{t("codeOptional")}</span>
          </Label>
          <Input
            id="del-code"
            name="trackingCode"
            type="text"
            maxLength={40}
            placeholder={t("codePlaceholder")}
            className="bg-white font-mono uppercase"
          />
        </div>
      </div>

      <div>
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? (
            <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" />
          ) : (
            <Trash2 aria-hidden />
          )}
          {pending ? t("pending") : t("submit")}
        </Button>
      </div>
    </form>
  );
}
