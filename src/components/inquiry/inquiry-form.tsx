"use client";

import { Check, CheckCircle2, Copy, Loader2, Send, ShieldCheck } from "lucide-react";
import Script from "next/script";
import { useLocale, useTranslations } from "next-intl";
import { useActionState, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "@/i18n/navigation";
import { submitInquiryAction, type InquiryFormState } from "@/lib/actions/inquiry";

type OppOption = {
  slug: string;
  title: string;
  sectorName: string;
  agencyName: string;
};

type Props = {
  opportunities: OppOption[];
  initialSlug?: string;
  defaultName?: string;
  defaultEmail?: string;
  turnstileSiteKey?: string;
};

export function InquiryForm({
  opportunities,
  initialSlug,
  defaultName = "",
  defaultEmail = "",
  turnstileSiteKey,
}: Props) {
  const t = useTranslations("inquiry");
  const locale = useLocale();
  const [state, formAction, pending] = useActionState<InquiryFormState, FormData>(
    submitInquiryAction,
    { status: "idle" },
  );
  const [selectedSlug, setSelectedSlug] = useState(
    initialSlug && opportunities.some((o) => o.slug === initialSlug)
      ? initialSlug
      : "none",
  );
  const [renderedAt] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);
  const errorSummaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.status === "error") {
      errorSummaryRef.current?.focus();
    }
  }, [state]);

  const selectedOpp = opportunities.find((o) => o.slug === selectedSlug) ?? null;

  if (state.status === "ok") {
    async function copyCode() {
      if (state.status !== "ok") return;
      try {
        await navigator.clipboard.writeText(state.trackingCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
      } catch {
        setCopied(false);
      }
    }

    return (
      <div
        role="status"
        className="rounded-card border border-border bg-white p-6 shadow-card sm:p-8"
      >
        <div className="flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-tint-green text-icon-green">
            <CheckCircle2 aria-hidden className="size-6" />
          </span>
          <div>
            <h2 className="text-2xl font-extrabold text-navy">{t("success.title")}</h2>
            <p className="mt-2 text-text-2">{t("success.body")}</p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-blue/25 bg-tint-blue-soft p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wider text-text-2 uppercase">
              {t("success.codeLabel")}
            </p>
            <p className="mt-1 font-mono text-2xl font-extrabold tracking-wider text-navy tabular-nums">
              {state.trackingCode}
            </p>
          </div>
          <Button type="button" variant="outline" onClick={copyCode}>
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
            {copied ? t("success.copied") : t("success.copy")}
          </Button>
        </div>

        <p className="mt-4 text-sm text-text-2">
          {state.mailSent
            ? t("success.mailSent", { email: state.email })
            : t("success.mailFailed")}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild>
            <Link href={{ pathname: "/lacak", query: { kode: state.trackingCode } }}>
              {t("success.trackCta")}
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">{t("success.backHome")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  const values = state.status === "error" ? state.values : undefined;
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  let bannerMessage: string | null = null;
  if (state.status === "error") {
    if (state.code === "validation") {
      bannerMessage = t("errorSummary");
    } else if (state.code === "rateLimited") {
      bannerMessage = t("errors.rateLimited", {
        minutes: Math.max(1, Math.ceil((state.retryAfterSec ?? 60) / 60)),
      });
    } else if (state.code === "captcha") {
      bannerMessage = t("errors.captcha");
    } else if (state.code === "spam") {
      bannerMessage = t("errors.spam");
    } else {
      bannerMessage = t("errors.generic");
    }
  }

  return (
    <form
      action={formAction}
      noValidate
      className="flex flex-col gap-5 rounded-card border border-border bg-white p-6 shadow-card sm:p-8"
    >
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="renderedAt" value={renderedAt} />
      <input type="hidden" name="opportunitySlug" value={selectedSlug} />
      {/* Honeypot anti-spam */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="inq-website">Website</label>
        <input id="inq-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {bannerMessage ? (
        <div
          ref={errorSummaryRef}
          tabIndex={-1}
          role="alert"
          className="rounded-xl bg-tint-pink px-4 py-3 text-sm font-medium text-icon-pink outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          {bannerMessage}
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="inq-opportunity" className="text-sm font-semibold text-navy">
          {t("selectedLabel")}
        </Label>
        <Select value={selectedSlug} onValueChange={setSelectedSlug}>
          <SelectTrigger id="inq-opportunity" className="w-full bg-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            <SelectItem value="none" className="min-h-touch">
              {t("noOpp")}
            </SelectItem>
            {opportunities.map((opp) => (
              <SelectItem key={opp.slug} value={opp.slug} className="min-h-touch">
                {opp.title} ({opp.sectorName})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {selectedOpp ? (
          <p className="text-xs text-text-2">
            {t("agencyNote", { agency: selectedOpp.agencyName })}
          </p>
        ) : null}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="inq-name" className="text-sm font-semibold text-navy">
            {t("name")} <span className="text-destructive">*</span>
          </Label>
          <Input
            id="inq-name"
            name="name"
            type="text"
            autoComplete="name"
            required
            maxLength={120}
            defaultValue={values?.name ?? defaultName}
            placeholder={t("namePlaceholder")}
            aria-invalid={fieldErrors?.name ? true : undefined}
            aria-describedby={fieldErrors?.name ? "inq-name-err" : undefined}
          />
          {fieldErrors?.name ? (
            <p id="inq-name-err" className="text-xs font-medium text-destructive">
              {t("errors.name")}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="inq-email" className="text-sm font-semibold text-navy">
            {t("email")} <span className="text-destructive">*</span>
          </Label>
          <Input
            id="inq-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={190}
            defaultValue={values?.email ?? defaultEmail}
            placeholder={t("emailPlaceholder")}
            aria-invalid={fieldErrors?.email ? true : undefined}
            aria-describedby={fieldErrors?.email ? "inq-email-err inq-email-hint" : "inq-email-hint"}
          />
          <p id="inq-email-hint" className="text-xs text-text-2">
            {t("emailHint")}
          </p>
          {fieldErrors?.email ? (
            <p id="inq-email-err" className="text-xs font-medium text-destructive">
              {t("errors.email")}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="inq-phone" className="text-sm font-semibold text-navy">
            {t("phone")} <span className="font-normal text-text-2">{t("phoneOptional")}</span>
          </Label>
          <Input
            id="inq-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            maxLength={30}
            defaultValue={values?.phone ?? ""}
            aria-invalid={fieldErrors?.phone ? true : undefined}
            aria-describedby={fieldErrors?.phone ? "inq-phone-err" : undefined}
          />
          {fieldErrors?.phone ? (
            <p id="inq-phone-err" className="text-xs font-medium text-destructive">
              {t("errors.phone")}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="inq-org" className="text-sm font-semibold text-navy">
            {t("organization")}{" "}
            <span className="font-normal text-text-2">{t("organizationOptional")}</span>
          </Label>
          <Input
            id="inq-org"
            name="organization"
            type="text"
            autoComplete="organization"
            maxLength={150}
            defaultValue={values?.organization ?? ""}
            aria-invalid={fieldErrors?.organization ? true : undefined}
            aria-describedby={fieldErrors?.organization ? "inq-org-err" : undefined}
          />
          {fieldErrors?.organization ? (
            <p id="inq-org-err" className="text-xs font-medium text-destructive">
              {t("errors.organization")}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="inq-message" className="text-sm font-semibold text-navy">
          {t("message")} <span className="text-destructive">*</span>
        </Label>
        <Textarea
          id="inq-message"
          name="message"
          required
          rows={5}
          maxLength={2000}
          defaultValue={values?.message ?? ""}
          placeholder={t("messagePlaceholder")}
          aria-invalid={fieldErrors?.message ? true : undefined}
          aria-describedby={fieldErrors?.message ? "inq-msg-err inq-msg-hint" : "inq-msg-hint"}
        />
        <p id="inq-msg-hint" className="text-xs text-text-2">
          {t("messageHint")}
        </p>
        {fieldErrors?.message ? (
          <p id="inq-msg-err" className="text-xs font-medium text-destructive">
            {t("errors.message")}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5 rounded-2xl bg-section p-4">
        <label className="flex min-h-touch cursor-pointer items-start gap-3 text-sm leading-relaxed text-text">
          <input
            type="checkbox"
            name="consent"
            required
            className="mt-1 size-5 shrink-0 rounded border-input accent-blue"
            aria-invalid={fieldErrors?.consent ? true : undefined}
            aria-describedby={fieldErrors?.consent ? "inq-consent-err" : undefined}
          />
          <span>
            {t("consentPrefix")}{" "}
            <Link href="/kebijakan-privasi" className="font-semibold text-blue underline underline-offset-4">
              {t("consentLink")}
            </Link>
            . <span className="text-destructive">*</span>
          </span>
        </label>
        {fieldErrors?.consent ? (
          <p id="inq-consent-err" className="pl-8 text-xs font-medium text-destructive">
            {t("errors.consent")}
          </p>
        ) : null}
      </div>

      {turnstileSiteKey ? (
        <>
          <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="lazyOnload" />
          <div className="cf-turnstile" data-sitekey={turnstileSiteKey} />
        </>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
        <p className="flex items-center gap-2 text-xs text-text-2">
          <ShieldCheck aria-hidden className="size-4 shrink-0 text-blue" />
          {t("privacyNote")}
        </p>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? (
            <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" />
          ) : (
            <Send aria-hidden />
          )}
          {pending ? t("pending") : t("submit")}
        </Button>
      </div>

      <p className="border-t border-border pt-4 text-xs text-text-2">{t("disclaimer")}</p>
    </form>
  );
}
