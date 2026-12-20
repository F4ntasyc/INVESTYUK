"use client";

import { Loader2, Plus, Trash2, Upload } from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useActionState, useState, useTransition } from "react";
import { ConfirmButton } from "@/components/dashboard/ui/confirm-button";
import { FlashBanner } from "@/components/dashboard/ui/flash-banner";
import { isSvg } from "@/components/site/container";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  addRequirementAction,
  deleteOpportunityImageAction,
  deleteOrArchiveOpportunityAction,
  deleteRequirementAction,
  saveOpportunityAction,
  setOpportunityCoverAction,
  uploadOpportunityImageAction,
  type OppFormState,
} from "@/lib/actions/dashboard-opportunity";
import type { PublishStatus } from "@/generated/prisma/client";

type InitialData = {
  id?: number;
  slug: string;
  titleId: string;
  titleEn: string;
  summaryId: string;
  summaryEn: string;
  descriptionId: string;
  descriptionEn: string;
  sectorId: number;
  districtId: number;
  address: string;
  latitude: string;
  longitude: string;
  investmentValue: string;
  estRoiPercent: string;
  paybackYears: string;
  landAreaHa: string;
  jobsEstimate: string;
  status: PublishStatus;
  featured: boolean;
  coverImageUrl?: string | null;
  images?: { id: number; url: string; altId: string | null }[];
  requirements?: { id: number; textId: string; textEn: string }[];
};

export function OpportunityForm({
  initial,
  sectors,
  districts,
}: {
  initial: InitialData;
  sectors: { id: number; name: string }[];
  districts: { id: number; name: string }[];
}) {
  const t = useTranslations("dashboard.opportunities");
  const tc = useTranslations("dashboard.common");
  const ts = useTranslations("dashboard.statuses");
  const locale = useLocale() as "id" | "en";
  const [state, formAction, pending] = useActionState<OppFormState, FormData>(
    saveOpportunityAction,
    { status: "idle" },
  );
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    startTransition(async () => {
      const res = await uploadOpportunityImageAction(fd);
      if (res.ok) {
        setUploadMsg(tc("saved"));
        form.reset();
      } else {
        setUploadMsg(`${tc("error")} (${res.error})`);
      }
    });
  }

  return (
    <div className="space-y-6">
      <form
        action={formAction}
        className="space-y-5 rounded-card border border-border bg-white p-6 shadow-card"
      >
        <input type="hidden" name="locale" value={locale} />
        {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}

        {state.status === "ok" ? <FlashBanner tone="success" message={tc("saved")} /> : null}
        {state.status === "forbidden" ? <FlashBanner tone="error" message={tc("forbidden")} /> : null}
        {state.status === "duplicateSlug" ? (
          <FlashBanner tone="error" message={`${tc("error")} (slug)`} />
        ) : null}
        {state.status === "error" ? (
          <FlashBanner
            tone="error"
            message={`${tc("error")}${state.message ? ` (${state.message})` : ""}`}
          />
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="opp-title-id">{t("fields.titleId")}</Label>
            <Input id="opp-title-id" name="titleId" defaultValue={initial.titleId} required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="opp-title-en">{t("fields.titleEn")}</Label>
            <Input id="opp-title-en" name="titleEn" defaultValue={initial.titleEn} required />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="opp-slug">{t("fields.slug")}</Label>
            <Input id="opp-slug" name="slug" defaultValue={initial.slug} required className="font-mono" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="opp-sector">{t("fields.sector")}</Label>
            <select
              id="opp-sector"
              name="sectorId"
              defaultValue={initial.sectorId}
              className="h-11 rounded-full border border-input bg-white px-4 text-sm"
            >
              {sectors.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="opp-district">{t("fields.district")}</Label>
            <select
              id="opp-district"
              name="districtId"
              defaultValue={initial.districtId}
              className="h-11 rounded-full border border-input bg-white px-4 text-sm"
            >
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="opp-sum-id">{t("fields.summaryId")}</Label>
            <Textarea id="opp-sum-id" name="summaryId" rows={3} defaultValue={initial.summaryId} required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="opp-sum-en">{t("fields.summaryEn")}</Label>
            <Textarea id="opp-sum-en" name="summaryEn" rows={3} defaultValue={initial.summaryEn} required />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="opp-desc-id">{t("fields.descriptionId")}</Label>
            <Textarea id="opp-desc-id" name="descriptionId" rows={6} defaultValue={initial.descriptionId} required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="opp-desc-en">{t("fields.descriptionEn")}</Label>
            <Textarea id="opp-desc-en" name="descriptionEn" rows={6} defaultValue={initial.descriptionEn} required />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="opp-address">{t("fields.address")}</Label>
            <Input id="opp-address" name="address" defaultValue={initial.address} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="opp-lat">{t("fields.latitude")}</Label>
            <Input id="opp-lat" name="latitude" type="number" step="0.000001" defaultValue={initial.latitude} required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="opp-lng">{t("fields.longitude")}</Label>
            <Input id="opp-lng" name="longitude" type="number" step="0.000001" defaultValue={initial.longitude} required />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="flex flex-col gap-1.5 lg:col-span-2">
            <Label htmlFor="opp-val">{t("fields.investmentValue")}</Label>
            <Input id="opp-val" name="investmentValue" inputMode="numeric" defaultValue={initial.investmentValue} required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="opp-roi">{t("fields.estRoiPercent")}</Label>
            <Input id="opp-roi" name="estRoiPercent" type="number" step="0.1" defaultValue={initial.estRoiPercent} required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="opp-pb">{t("fields.paybackYears")}</Label>
            <Input id="opp-pb" name="paybackYears" type="number" step="0.1" defaultValue={initial.paybackYears} required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="opp-land">{t("fields.landAreaHa")}</Label>
            <Input id="opp-land" name="landAreaHa" type="number" step="0.01" defaultValue={initial.landAreaHa} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3 sm:items-end">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="opp-jobs">{t("fields.jobsEstimate")}</Label>
            <Input id="opp-jobs" name="jobsEstimate" type="number" min={0} defaultValue={initial.jobsEstimate} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="opp-status">{t("fields.status")}</Label>
            <select
              id="opp-status"
              name="status"
              defaultValue={initial.status}
              className="h-11 rounded-full border border-input bg-white px-4 text-sm"
            >
              {(["DRAFT", "PUBLISHED", "ARCHIVED"] as const).map((s) => (
                <option key={s} value={s}>
                  {ts(s)}
                </option>
              ))}
            </select>
          </div>
          <label className="flex min-h-touch cursor-pointer items-center gap-2 text-sm font-medium text-navy">
            <input type="checkbox" name="featured" defaultChecked={initial.featured} className="size-4 accent-blue" />
            {t("fields.featured")}
          </label>
        </div>

        <p className="text-xs text-text-2">{t("embeddingNote")}</p>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          {initial.id ? (
            <ConfirmButton
              label={tc("delete")}
              confirmLabel={tc("confirm")}
              cancelLabel={tc("cancel")}
              disabled={busy}
              onConfirm={() =>
                startTransition(() => deleteOrArchiveOpportunityAction(initial.id!, locale))
              }
            />
          ) : (
            <span />
          )}
          <Button type="submit" disabled={pending}>
            {pending ? <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" /> : null}
            {pending ? tc("saving") : tc("save")}
          </Button>
        </div>
      </form>

      {initial.id ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Galeri Gambar */}
          <section className="space-y-4 rounded-card border border-border bg-white p-6 shadow-card">
            <h2 className="text-lg font-bold text-navy">{t("imagesTitle")}</h2>
            {uploadMsg ? <p className="text-xs font-medium text-blue">{uploadMsg}</p> : null}
            <form onSubmit={handleUpload} className="space-y-3 rounded-xl bg-section p-4">
              <input type="hidden" name="opportunityId" value={initial.id} />
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="img-file" className="text-xs">
                  {t("uploadLabel")}
                </Label>
                <Input id="img-file" name="file" type="file" accept="image/jpeg,image/png,image/webp" required className="bg-white pt-2" />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Input name="altId" placeholder={t("altId")} className="bg-white text-sm" />
                <Input name="altEn" placeholder={t("altEn")} className="bg-white text-sm" />
              </div>
              <Button type="submit" size="sm" disabled={busy}>
                <Upload aria-hidden />
                {t("uploadButton")}
              </Button>
            </form>

            {initial.images && initial.images.length > 0 ? (
              <ul className="grid grid-cols-2 gap-3">
                {initial.images.map((img) => {
                  const isCover = initial.coverImageUrl === img.url;
                  return (
                    <li key={img.id} className="space-y-1.5 rounded-xl border border-border p-2">
                      <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-section">
                        <Image
                          src={img.url}
                          alt={img.altId ?? ""}
                          fill
                          sizes="200px"
                          className="object-cover"
                          unoptimized={isSvg(img.url) || img.url.startsWith("/api/uploads/")}
                        />
                        {isCover ? (
                          <span className="absolute top-1.5 left-1.5 rounded-full bg-navy px-2 py-0.5 text-[10px] font-bold text-white">
                            {t("coverBadge")}
                          </span>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        {!isCover ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            className="flex-1 text-xs"
                            onClick={() => startTransition(() => setOpportunityCoverAction(img.id))}
                          >
                            {t("setCover")}
                          </Button>
                        ) : null}
                        <ConfirmButton
                          label={tc("delete")}
                          confirmLabel={tc("confirm")}
                          cancelLabel={tc("cancel")}
                          disabled={busy}
                          variant="outline"
                          onConfirm={() =>
                            startTransition(() => deleteOpportunityImageAction(img.id))
                          }
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-text-2">{t("noImages")}</p>
            )}
          </section>

          {/* Persyaratan */}
          <section className="space-y-4 rounded-card border border-border bg-white p-6 shadow-card">
            <h2 className="text-lg font-bold text-navy">{t("requirementsTitle")}</h2>
            <form action={addRequirementAction} className="space-y-3 rounded-xl bg-section p-4">
              <input type="hidden" name="opportunityId" value={initial.id} />
              <Input name="textId" placeholder={t("reqId")} required className="bg-white text-sm" />
              <Input name="textEn" placeholder={t("reqEn")} required className="bg-white text-sm" />
              <Button type="submit" size="sm">
                <Plus aria-hidden />
                {t("addReq")}
              </Button>
            </form>

            {initial.requirements && initial.requirements.length > 0 ? (
              <ul className="divide-y divide-border text-sm">
                {initial.requirements.map((r) => (
                  <li key={r.id} className="flex items-start justify-between gap-2 py-2.5">
                    <div>
                      <p className="font-medium text-navy">{r.textId}</p>
                      <p className="text-xs text-text-2">{r.textEn}</p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="text-destructive"
                      disabled={busy}
                      aria-label={tc("delete")}
                      onClick={() => startTransition(() => deleteRequirementAction(r.id))}
                    >
                      <Trash2 aria-hidden className="size-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-text-2">{t("noReqs")}</p>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}
