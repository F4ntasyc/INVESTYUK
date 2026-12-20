"use client";

import { Eye, Lock } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import { FlashBanner } from "@/components/dashboard/ui/flash-banner";
import { StatusBadge } from "@/components/dashboard/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "@/i18n/navigation";
import {
  addInternalNoteAction,
  assignInquiryAction,
  replyInquiryAction,
  revealInquiryContactAction,
  updateInquiryStatusAction,
} from "@/lib/actions/dashboard-inquiry";
import type { InquiryEventType, InquiryStatus, Role } from "@/generated/prisma/client";

type Props = {
  role: Role;
  inquiry: {
    id: number;
    trackingCode: string;
    status: InquiryStatus;
    anonymized: boolean;
    senderName: string;
    maskedEmail: string;
    maskedPhone: string;
    organization: string | null;
    message: string;
    createdAt: string;
    assignedAgencyId: number | null;
    suggestedAgencyName: string | null;
    opportunity: { slug: string; title: string; sectorName: string } | null;
    agencies: { id: number; name: string }[];
    events: {
      id: number;
      type: InquiryEventType;
      fromStatus: InquiryStatus | null;
      toStatus: InquiryStatus | null;
      message: string | null;
      isPublic: boolean;
      actorLabel: string | null;
      createdAt: string;
    }[];
  };
};

export function InquiryDetailPanel({ role, inquiry }: Props) {
  const t = useTranslations("dashboardAdmin.inquiries");
  const tc = useTranslations("dashboard.common");
  const ts = useTranslations("dashboard.statuses");
  const locale = useLocale();
  const [revealed, setRevealed] = useState<{
    email: string;
    phone: string | null;
    organization: string | null;
  } | null>(null);
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; msg: string } | null>(null);
  const [busy, startTransition] = useTransition();
  const replyFormRef = useRef<HTMLFormElement>(null);
  const noteFormRef = useRef<HTMLFormElement>(null);

  const dateFmt = new Intl.DateTimeFormat(locale === "en" ? "en-US" : "id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div className="space-y-6">
      {feedback ? <FlashBanner tone={feedback.tone} message={feedback.msg} /> : null}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        {/* Kolom kiri: pesan & linimasa */}
        <div className="space-y-6">
          <section className="rounded-card border border-border bg-white p-6 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-navy">{t("messageTitle")}</h2>
              <StatusBadge status={inquiry.status} label={ts(inquiry.status)} />
            </div>
            {inquiry.opportunity ? (
              <p className="mt-2 text-xs text-text-2">
                {t("colOpp")}:{" "}
                <Link href={`/peluang/${inquiry.opportunity.slug}`} className="font-semibold text-blue hover:underline">
                  {inquiry.opportunity.title}
                </Link>{" "}
                ({inquiry.opportunity.sectorName})
              </p>
            ) : null}
            <p className="mt-4 whitespace-pre-line rounded-xl bg-section p-4 text-sm leading-relaxed text-text">
              {inquiry.message}
            </p>
          </section>

          <section className="rounded-card border border-border bg-white p-6 shadow-card">
            <h2 className="mb-4 text-lg font-bold text-navy">{t("timelineTitle")}</h2>
            <ol className="space-y-3 border-l-2 border-border pl-4">
              {inquiry.events.map((ev) => (
                <li key={ev.id} className="rounded-xl border border-border bg-section/60 p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-navy">{t(`eventLabels.${ev.type}`)}</span>
                      {ev.toStatus ? (
                        <StatusBadge status={ev.toStatus} label={ts(ev.toStatus)} />
                      ) : null}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          ev.isPublic
                            ? "bg-tint-blue text-icon-blue"
                            : "bg-tint-orange text-icon-orange"
                        }`}
                      >
                        {ev.isPublic ? t("publicBadge") : t("internalBadge")}
                      </span>
                    </div>
                    <time className="text-xs text-text-2 tabular-nums">
                      {dateFmt.format(new Date(ev.createdAt))}
                    </time>
                  </div>
                  {ev.actorLabel ? (
                    <p className="mt-1 text-xs text-text-2">{ev.actorLabel}</p>
                  ) : null}
                  {ev.message ? (
                    <p className="mt-2 whitespace-pre-line text-sm text-text">{ev.message}</p>
                  ) : null}
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* Kolom kanan: kontak & aksi */}
        <div className="space-y-6">
          <section className="space-y-3 rounded-card border border-border bg-white p-6 shadow-card">
            <h2 className="text-lg font-bold text-navy">{t("contactTitle")}</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-text-2">{t("colSender")}</dt>
                <dd className="font-semibold text-navy">{inquiry.senderName}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-text-2">Email</dt>
                <dd className="font-mono text-navy">
                  {revealed ? revealed.email : inquiry.maskedEmail}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-text-2">{t("phoneLabel")}</dt>
                <dd className="font-mono text-navy">
                  {revealed ? revealed.phone || "—" : inquiry.maskedPhone}
                </dd>
              </div>
              {revealed?.organization || inquiry.organization ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-text-2">{t("orgLabel")}</dt>
                  <dd className="text-navy">{revealed?.organization ?? inquiry.organization}</dd>
                </div>
              ) : null}
            </dl>
            {!inquiry.anonymized && !revealed ? (
              <div className="pt-2">
                <p className="mb-2 text-xs text-text-2">{t("contactHidden")}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    startTransition(async () => {
                      const res = await revealInquiryContactAction(inquiry.id);
                      if (res.ok) {
                        setRevealed({
                          email: res.email,
                          phone: res.phone,
                          organization: res.organization,
                        });
                      } else {
                        setFeedback({ tone: "error", msg: tc("error") });
                      }
                    })
                  }
                >
                  <Eye aria-hidden className="size-4" />
                  {t("revealContact")}
                </Button>
              </div>
            ) : null}
          </section>

          {role === "ADMIN" ? (
            <form
              action={(fd) =>
                startTransition(async () => {
                  const res = await assignInquiryAction(fd);
                  setFeedback(
                    res.ok
                      ? { tone: "success", msg: tc("saved") }
                      : { tone: "error", msg: tc("error") },
                  );
                })
              }
              className="space-y-3 rounded-card border border-border bg-white p-5 shadow-card"
            >
              <input type="hidden" name="inquiryId" value={inquiry.id} />
              <h2 className="text-sm font-bold text-navy">{t("assignTitle")}</h2>
              {inquiry.suggestedAgencyName ? (
                <p className="text-xs text-text-2">
                  {t("suggestedAgency", { agency: inquiry.suggestedAgencyName })}
                </p>
              ) : null}
              <select
                name="agencyId"
                defaultValue={inquiry.assignedAgencyId ?? ""}
                className="h-11 w-full rounded-full border border-input bg-white px-4 text-sm"
              >
                <option value="">{t("unassigned")}</option>
                {inquiry.agencies.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <Button type="submit" size="sm" disabled={busy}>
                {t("assignButton")}
              </Button>
            </form>
          ) : null}

          <form
            action={(fd) =>
              startTransition(async () => {
                const res = await updateInquiryStatusAction(fd);
                if (res.ok) {
                  setFeedback({ tone: "success", msg: tc("saved") });
                } else {
                  setFeedback({
                    tone: "error",
                    msg: res.error === "transition" ? t("invalidTransition") : tc("error"),
                  });
                }
              })
            }
            className="space-y-3 rounded-card border border-border bg-white p-5 shadow-card"
          >
            <input type="hidden" name="inquiryId" value={inquiry.id} />
            <h2 className="text-sm font-bold text-navy">{t("statusTitle")}</h2>
            <select
              name="status"
              defaultValue={inquiry.status}
              className="h-11 w-full rounded-full border border-input bg-white px-4 text-sm"
            >
              {(["NEW", "IN_PROGRESS", "REPLIED", "DONE"] as const).map((s) => (
                <option key={s} value={s}>
                  {ts(s)}
                </option>
              ))}
            </select>
            <Button type="submit" size="sm" disabled={busy}>
              {t("statusButton")}
            </Button>
          </form>

          <form
            ref={replyFormRef}
            action={(fd) =>
              startTransition(async () => {
                const res = await replyInquiryAction(fd);
                if (res.ok) {
                  replyFormRef.current?.reset();
                  setFeedback({ tone: "success", msg: tc("saved") });
                } else {
                  setFeedback({ tone: "error", msg: tc("error") });
                }
              })
            }
            className="space-y-3 rounded-card border border-border bg-white p-5 shadow-card"
          >
            <input type="hidden" name="inquiryId" value={inquiry.id} />
            <h2 className="text-sm font-bold text-navy">{t("replyTitle")}</h2>
            <Textarea name="message" rows={4} required placeholder={t("replyPlaceholder")} />
            <Button type="submit" size="sm" disabled={busy}>
              {t("replyButton")}
            </Button>
          </form>

          <form
            ref={noteFormRef}
            action={(fd) =>
              startTransition(async () => {
                const res = await addInternalNoteAction(fd);
                if (res.ok) {
                  noteFormRef.current?.reset();
                  setFeedback({ tone: "success", msg: tc("saved") });
                } else {
                  setFeedback({ tone: "error", msg: tc("error") });
                }
              })
            }
            className="space-y-3 rounded-card border border-tint-orange bg-tint-orange/30 p-5"
          >
            <input type="hidden" name="inquiryId" value={inquiry.id} />
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-navy">
              <Lock aria-hidden className="size-4 text-icon-orange" />
              {t("noteTitle")}
            </h2>
            <Textarea
              name="message"
              rows={3}
              required
              placeholder={t("notePlaceholder")}
              className="bg-white"
            />
            <Button type="submit" variant="secondary" size="sm" disabled={busy}>
              {t("noteButton")}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
