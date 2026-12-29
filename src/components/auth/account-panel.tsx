"use client";

import { ArrowRight, Bookmark, CheckCircle2, LayoutDashboard, Loader2, Trash2, AlertCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useActionState, useEffect, useTransition } from "react";
import { OpportunityCard } from "@/components/site/opportunity-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link } from "@/i18n/navigation";
import {
  changePasswordAction,
  mergeSavedAction,
  removeSavedAction,
  updateProfileAction,
  type PasswordState,
  type ProfileState,
} from "@/lib/actions/account";
import type { OpportunityCardData } from "@/lib/data/opportunities";
import type { InquiryStatus, Role } from "@/generated/prisma/client";

const SAVED_KEY = "investyuk:saved";

type Props = {
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
    emailVerified: boolean;
  };
  inquiries: {
    id: number;
    trackingCode: string;
    status: InquiryStatus;
    createdAt: string;
    opportunity: { slug: string; title: string } | null;
  }[];
  saved: OpportunityCardData[];
};

export function AccountPanel({ user, inquiries, saved }: Props) {
  const t = useTranslations("auth.account");
  const ta = useTranslations("auth");
  const locale = useLocale();
  const [profileState, profileAction, profilePending] = useActionState<ProfileState, FormData>(
    updateProfileAction,
    { status: "idle" },
  );
  const [passwordState, passwordAction, passwordPending] = useActionState<PasswordState, FormData>(
    changePasswordAction,
    { status: "idle" },
  );
  const [removing, startRemoving] = useTransition();

  // Sinkronkan peluang tersimpan tamu dari localStorage ke akun setelah login (FR-PUB-12).
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SAVED_KEY);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length === 0) return;
      const ids = parsed.filter((v): v is number => Number.isInteger(v) && v > 0);
      if (ids.length === 0) return;
      mergeSavedAction(ids)
        .then(() => {
          window.localStorage.removeItem(SAVED_KEY);
          window.dispatchEvent(new Event("investyuk:saved-changed"));
        })
        .catch(() => {});
    } catch {
      /* abaikan error akses localStorage */
    }
  }, []);

  const dateFmt = new Intl.DateTimeFormat(locale === "en" ? "en-US" : "id-ID", {
    dateStyle: "medium",
  });

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1>
          <p className="mt-2 text-base text-text-2">{t("subtitle")}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {user.emailVerified ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-tint-green px-3 py-1 text-[13px] font-semibold text-icon-green">
                <CheckCircle2 aria-hidden className="size-3.5" />
                {t("verifiedBadge")}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-tint-orange px-3 py-1 text-[13px] font-semibold text-icon-orange">
                <AlertCircle aria-hidden className="size-3.5" />
                {t("unverifiedBadge")}
              </span>
            )}
            <span className="text-[13px] text-text-2">{user.email}</span>
          </div>
          {!user.emailVerified ? (
            <p className="mt-2 max-w-xl text-[13px] text-text-2">{t("unverifiedNote")}</p>
          ) : null}
        </div>
        {user.role === "ADMIN" || user.role === "DINAS" ? (
          <Button asChild>
            <Link href="/dashboard">
              <LayoutDashboard aria-hidden />
              {t("goDashboard")}
            </Link>
          </Button>
        ) : null}
      </div>

      {/* Riwayat Inquiry */}
      <section className="rounded-card border border-border bg-white p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-navy">{t("inquiriesTitle")}</h2>
          <Button asChild variant="outline" size="sm">
            <Link href="/inquiry">{t("inquiriesCta")}</Link>
          </Button>
        </div>

        {inquiries.length === 0 ? (
          <p className="mt-4 text-sm text-text-2">{t("inquiriesEmpty")}</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[13px] font-semibold tracking-wider text-text-2 uppercase">
                  <th className="py-3 pr-4">{t("inquiryCode")}</th>
                  <th className="py-3 pr-4">{t("inquiryOpp")}</th>
                  <th className="py-3 pr-4">{t("inquiryStatus")}</th>
                  <th className="py-3 pr-4">{t("inquiryDate")}</th>
                  <th className="py-3 text-right">
                    <span className="sr-only">{t("inquiryTrack")}</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {inquiries.map((inq) => (
                  <tr key={inq.id}>
                    <td className="py-3 pr-4 font-mono font-semibold text-navy tabular-nums">
                      {inq.trackingCode}
                    </td>
                    <td className="py-3 pr-4 text-text">
                      {inq.opportunity ? (
                        <Link
                          href={`/peluang/${inq.opportunity.slug}`}
                          className="hover:text-blue hover:underline"
                        >
                          {inq.opportunity.title}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <span className="inline-flex rounded-full bg-tint-blue px-2.5 py-0.5 text-[13px] font-semibold text-icon-blue">
                        {t(`statuses.${inq.status}`)}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-text-2 tabular-nums">
                      {dateFmt.format(new Date(inq.createdAt))}
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        href={{ pathname: "/lacak", query: { kode: inq.trackingCode } }}
                        className="inline-flex min-h-touch items-center gap-1 font-semibold text-blue hover:underline"
                      >
                        {t("inquiryTrack")}
                        <ArrowRight aria-hidden className="size-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Peluang Tersimpan */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-xl font-bold text-navy">
            <Bookmark aria-hidden className="size-5 text-blue" />
            {t("savedTitle")}
          </h2>
          <Button asChild variant="outline" size="sm">
            <Link href="/peluang">{t("savedCta")}</Link>
          </Button>
        </div>

        {saved.length === 0 ? (
          <div className="rounded-card border border-dashed border-border bg-section p-6 text-sm text-text-2">
            {t("savedEmpty")}
          </div>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {saved.map((card) => (
              <li key={card.id} className="flex flex-col gap-2">
                <OpportunityCard opportunity={card} className="w-full flex-1" />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={removing}
                  className="self-start text-destructive hover:bg-tint-pink hover:text-icon-pink"
                  onClick={() => startRemoving(() => removeSavedAction(card.id))}
                >
                  <Trash2 aria-hidden />
                  {t("removeSaved")}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Profil & Kata Sandi */}
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          action={profileAction}
          className="flex flex-col gap-4 rounded-card border border-border bg-white p-6 shadow-card"
        >
          <h2 className="text-xl font-bold text-navy">{t("profileTitle")}</h2>
          {profileState.status === "ok" ? (
            <p role="status" className="rounded-xl bg-tint-green/60 px-4 py-2 text-sm font-medium text-icon-green">
              {t("nameSaved")}
            </p>
          ) : null}
          {profileState.status === "error" ? (
            <p role="alert" className="rounded-xl bg-tint-pink px-4 py-2 text-sm font-medium text-icon-pink">
              {t("profileError")}
            </p>
          ) : null}
          <div className="flex flex-col gap-2">
            <Label htmlFor="acc-name" className="text-sm font-semibold text-navy">
              {ta("name")}
            </Label>
            <Input id="acc-name" name="name" defaultValue={user.name} required maxLength={100} />
          </div>
          <Button type="submit" disabled={profilePending} className="self-start">
            {profilePending ? <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" /> : null}
            {profilePending ? t("saving") : t("saveProfile")}
          </Button>
        </form>

        <form
          action={passwordAction}
          className="flex flex-col gap-4 rounded-card border border-border bg-white p-6 shadow-card"
        >
          <h2 className="text-xl font-bold text-navy">{t("passwordTitle")}</h2>
          {passwordState.status === "ok" ? (
            <p role="status" className="rounded-xl bg-tint-green/60 px-4 py-2 text-sm font-medium text-icon-green">
              {t("passwordSaved")}
            </p>
          ) : null}
          {passwordState.status === "wrong" ? (
            <p role="alert" className="rounded-xl bg-tint-pink px-4 py-2 text-sm font-medium text-icon-pink">
              {t("passwordWrong")}
            </p>
          ) : null}
          {passwordState.status === "error" ? (
            <p role="alert" className="rounded-xl bg-tint-pink px-4 py-2 text-sm font-medium text-icon-pink">
              {t("profileError")}
            </p>
          ) : null}
          <div className="flex flex-col gap-2">
            <Label htmlFor="acc-cur-pw" className="text-sm font-semibold text-navy">
              {t("currentPassword")}
            </Label>
            <Input id="acc-cur-pw" name="currentPassword" type="password" required maxLength={200} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="acc-new-pw" className="text-sm font-semibold text-navy">
              {t("newPassword")}
            </Label>
            <Input id="acc-new-pw" name="newPassword" type="password" required maxLength={200} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="acc-cf-pw" className="text-sm font-semibold text-navy">
              {ta("confirmPassword")}
            </Label>
            <Input id="acc-cf-pw" name="confirmPassword" type="password" required maxLength={200} />
          </div>
          <Button type="submit" variant="secondary" disabled={passwordPending} className="self-start">
            {passwordPending ? <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" /> : null}
            {passwordPending ? t("saving") : t("changePassword")}
          </Button>
        </form>
      </div>
    </div>
  );
}
