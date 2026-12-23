"use client";

import { ArrowRight, CheckCircle2, Clock, Loader2, Search, SearchX } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "cn";
import { Link } from "@/i18n/navigation";
import { trackInquiryAction, type TrackLookupState } from "@/lib/actions/inquiry";
import type { InquiryStatus } from "@/generated/prisma/client";

const STEPS: InquiryStatus[] = ["NEW", "IN_PROGRESS", "REPLIED", "DONE"];

export function TrackForm({ initialCode = "" }: { initialCode?: string }) {
  const t = useTranslations("track");
  const locale = useLocale();
  const [state, formAction, pending] = useActionState<TrackLookupState, FormData>(
    trackInquiryAction,
    { status: "idle" },
  );

  const dateFmt = new Intl.DateTimeFormat(locale === "en" ? "en-US" : "id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div className="flex flex-col gap-8">
      <form
        action={formAction}
        noValidate
        className="grid gap-4 rounded-card border border-border bg-white p-6 shadow-card sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-end"
      >
        <input type="hidden" name="locale" value={locale} />
        <div className="flex flex-col gap-2">
          <Label htmlFor="track-code" className="text-sm font-semibold text-navy">
            {t("codeLabel")}
          </Label>
          <Input
            id="track-code"
            name="trackingCode"
            type="text"
            defaultValue={initialCode}
            maxLength={40}
            required
            placeholder={t("codePlaceholder")}
            className="font-mono uppercase"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="track-email" className="text-sm font-semibold text-navy">
            {t("emailLabel")}
          </Label>
          <Input
            id="track-email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={190}
            required
            placeholder={t("emailPlaceholder")}
          />
        </div>
        <Button type="submit" disabled={pending} className="sm:col-span-2 lg:col-span-1">
          {pending ? (
            <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" />
          ) : (
            <Search aria-hidden />
          )}
          {pending ? t("pending") : t("submit")}
        </Button>
        <p className="text-xs text-text-2 sm:col-span-2 lg:col-span-3">{t("privacyNote")}</p>
      </form>

      <div aria-live="polite" aria-busy={pending}>
        {state.status === "invalid" ? (
          <p role="alert" className="rounded-card bg-tint-pink px-5 py-4 text-sm font-medium text-icon-pink">
            {t("invalidInput")}
          </p>
        ) : null}

        {state.status === "rateLimited" ? (
          <p role="alert" className="rounded-card bg-tint-pink px-5 py-4 text-sm font-medium text-icon-pink">
            {t("rateLimited", {
              minutes: Math.max(1, Math.ceil(state.retryAfterSec / 60)),
            })}
          </p>
        ) : null}

        {state.status === "error" ? (
          <p role="alert" className="rounded-card bg-tint-pink px-5 py-4 text-sm font-medium text-icon-pink">
            {t("genericError")}
          </p>
        ) : null}

        {state.status === "not_found" ? (
          <div className="flex flex-col items-start gap-3 rounded-card border border-dashed border-border bg-section p-6 sm:p-8">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-tint-blue text-icon-blue">
              <SearchX aria-hidden className="size-6" />
            </span>
            <h2 className="text-xl font-bold">{t("notFoundTitle")}</h2>
            <p className="max-w-xl text-sm leading-relaxed text-text-2">{t("notFoundBody")}</p>
          </div>
        ) : null}

        {state.status === "ok" ? (
          <div className="space-y-6 rounded-card border border-border bg-white p-6 shadow-card sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
              <div>
                <p className="text-xs font-semibold tracking-wider text-text-2 uppercase">
                  {t("resultTitle")}
                </p>
                <h2 className="mt-1 font-mono text-2xl font-extrabold text-navy tabular-nums">
                  {state.inquiry.trackingCode}
                </h2>
              </div>
              <span className="rounded-full bg-tint-blue px-4 py-1.5 text-sm font-bold text-icon-blue">
                {t(`statuses.${state.inquiry.status}`)}
              </span>
            </div>

            <nav aria-label={t("stepLabel")}>
              <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {STEPS.map((step, idx) => {
                  const currentIdx = STEPS.indexOf(state.inquiry.status);
                  const reached = idx <= currentIdx;
                  const active = idx === currentIdx;
                  return (
                    <li
                      key={step}
                      aria-current={active ? "step" : undefined}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold",
                        active
                          ? "border-blue bg-tint-blue-soft text-navy"
                          : reached
                            ? "border-tint-green bg-tint-green/60 text-icon-green"
                            : "border-border bg-section text-text-2",
                      )}
                    >
                      {reached ? (
                        <CheckCircle2 aria-hidden className="size-4 shrink-0" />
                      ) : (
                        <Clock aria-hidden className="size-4 shrink-0" />
                      )}
                      {t(`statuses.${step}`)}
                    </li>
                  );
                })}
              </ol>
            </nav>

            <dl className="grid gap-4 rounded-2xl bg-section p-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-text-2">{t("oppLabel")}</dt>
                <dd className="mt-1 font-semibold text-navy">
                  {state.inquiry.opportunity ? (
                    <Link
                      href={`/peluang/${state.inquiry.opportunity.slug}`}
                      className="inline-flex items-center gap-1 text-blue hover:underline"
                    >
                      {state.inquiry.opportunity.title}
                      <ArrowRight aria-hidden className="size-3.5" />
                    </Link>
                  ) : (
                    "—"
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-text-2">{t("agencyLabel")}</dt>
                <dd className="mt-1 font-semibold text-navy">
                  {state.inquiry.agencyName ?? t("unassigned")}
                </dd>
              </div>
              <div>
                <dt className="text-text-2">{t("submittedAt")}</dt>
                <dd className="mt-1 font-semibold text-navy tabular-nums">
                  {dateFmt.format(new Date(state.inquiry.createdAt))}
                </dd>
              </div>
            </dl>

            <div>
              <h3 className="text-lg font-bold text-navy">{t("timelineTitle")}</h3>
              <p className="mt-1 text-xs text-text-2">{t("publicOnly")}</p>
              <ol className="mt-4 space-y-4 border-l-2 border-border pl-5">
                {state.inquiry.events.map((ev) => (
                  <li key={ev.id} className="relative">
                    <span
                      aria-hidden
                      className="absolute top-1.5 -left-[1.68rem] size-3 rounded-full border-2 border-white bg-blue"
                    />
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-sm font-bold text-navy">
                        {t(`events.${ev.type}`)}
                        {ev.toStatus ? ` — ${t(`statuses.${ev.toStatus}`)}` : ""}
                      </p>
                      <time className="text-xs text-text-2 tabular-nums">
                        {dateFmt.format(new Date(ev.createdAt))}
                      </time>
                    </div>
                    {ev.message ? (
                      <p className="mt-2 whitespace-pre-line rounded-xl bg-section px-4 py-3 text-sm leading-relaxed text-text">
                        {ev.message}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
