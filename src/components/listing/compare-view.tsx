"use client";

import { ArrowRight, Check, Copy, Scale, Trash2 } from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { isSvg } from "@/components/site/container";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { OpportunityCompareData } from "@/lib/data/opportunities";
import { formatNumber } from "@/lib/format";
import type { Locale } from "@/i18n/routing";

const KEY = "investyuk:bandingkan";
const EVENT = "investyuk:bandingkan-berubah";

export function CompareView({
  initialItems,
  hasQueryIds,
}: {
  initialItems: OpportunityCompareData[];
  hasQueryIds: boolean;
}) {
  const t = useTranslations("compare");
  const locale = useLocale() as Locale;
  const [items, setItems] = useState<OpportunityCompareData[]>(initialItems);
  const [loading, setLoading] = useState(!hasQueryIds);
  const [copied, setCopied] = useState(false);

  async function copyShareLink() {
    const idsParam = items.map((i) => i.id).join(",");
    const url = new URL(window.location.href);
    url.searchParams.set("ids", idsParam);
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(false);
    }
  }

  useEffect(() => {
    if (hasQueryIds) return;
    let active = true;
    try {
      const raw = window.localStorage.getItem(KEY) ?? "[]";
      const parsed: unknown = JSON.parse(raw);
      const ids = Array.isArray(parsed)
        ? parsed.filter((v): v is number => Number.isInteger(v) && v > 0).slice(0, 3)
        : [];
      if (ids.length === 0) {
        queueMicrotask(() => {
          if (active) setLoading(false);
        });
        return;
      }
      fetch(`/api/opportunities/compare?ids=${ids.join(",")}&locale=${locale}`)
        .then((r) => r.json())
        .then((data: { items?: OpportunityCompareData[] }) => {
          if (active) {
            setItems(data.items ?? []);
            setLoading(false);
          }
        })
        .catch(() => {
          if (active) setLoading(false);
        });
    } catch {
      queueMicrotask(() => {
        if (active) setLoading(false);
      });
    }
    return () => {
      active = false;
    };
  }, [hasQueryIds, locale]);

  function removeItem(id: number) {
    const next = items.filter((i) => i.id !== id);
    setItems(next);
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next.map((i) => i.id)));
      window.dispatchEvent(new Event(EVENT));
    } catch {
      /* abaikan */
    }
  }

  if (loading) {
    return (
      <div className="rounded-card border border-border bg-white p-10 text-center text-sm text-text-2">
        …
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-card border border-dashed border-border bg-section p-8 sm:p-10">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-tint-blue text-icon-blue">
          <Scale aria-hidden className="size-6" />
        </span>
        <h2 className="text-xl font-bold text-navy">{t("emptyTitle")}</h2>
        <p className="max-w-xl text-text-2">{t("emptyBody")}</p>
        <Button asChild>
          <Link href="/peluang">{t("browseCta")}</Link>
        </Button>
      </div>
    );
  }

  const minVal = Math.min(...items.map((i) => i.investmentValueNum));
  const maxRoi = Math.max(...items.map((i) => i.estRoiPercent));
  const minPayback = Math.min(...items.map((i) => i.paybackYears));
  const maxJobs = Math.max(...items.map((i) => i.jobsEstimate ?? 0));

  const bestBadge = (
    <span className="ml-2 inline-flex rounded-full bg-tint-green px-2 py-0.5 text-[11px] font-bold text-icon-green">
      {t("best")}
    </span>
  );

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-card border border-border bg-white shadow-card">
        <table className="w-full min-w-[42rem] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border align-top">
              <th className="w-48 bg-section p-4 text-xs font-bold tracking-wider text-text-2 uppercase">
                {t("metric")}
              </th>
              {items.map((o) => (
                <th key={o.id} className="min-w-56 p-4 font-normal">
                  <div className="space-y-3">
                    <div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-section">
                      <Image
                        src={o.imageSrc}
                        alt={o.imageAlt}
                        fill
                        sizes="300px"
                        className="object-cover"
                        unoptimized={isSvg(o.imageSrc) || o.imageSrc.startsWith("/api/uploads/")}
                      />
                    </div>
                    <h2 className="text-base leading-snug font-bold text-navy">{o.title}</h2>
                    <div className="flex flex-wrap gap-2">
                      <Button asChild size="sm">
                        <Link href={{ pathname: "/inquiry", query: { peluang: o.slug } }}>
                          {t("inquiry")}
                        </Link>
                      </Button>
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/peluang/${o.slug}`}>
                          {t("detail")}
                          <ArrowRight aria-hidden className="size-3.5" />
                        </Link>
                      </Button>
                      <button
                        type="button"
                        onClick={() => removeItem(o.id)}
                        className="inline-flex min-h-touch items-center gap-1 rounded-full px-3 text-xs font-semibold text-destructive hover:bg-tint-pink"
                      >
                        <Trash2 aria-hidden className="size-3.5" />
                        {t("remove")}
                      </button>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            <tr>
              <th className="bg-section p-4 font-semibold text-navy">{t("rows.sector")}</th>
              {items.map((o) => (
                <td key={o.id} className="p-4">{o.sectorName}</td>
              ))}
            </tr>
            <tr>
              <th className="bg-section p-4 font-semibold text-navy">{t("rows.district")}</th>
              {items.map((o) => (
                <td key={o.id} className="p-4">{o.districtName}</td>
              ))}
            </tr>
            <tr>
              <th className="bg-section p-4 font-semibold text-navy">{t("rows.cluster")}</th>
              {items.map((o) => (
                <td key={o.id} className="p-4">{o.clusterLabel ?? t("na")}</td>
              ))}
            </tr>
            <tr>
              <th className="bg-section p-4 font-semibold text-navy">{t("rows.value")}</th>
              {items.map((o) => (
                <td key={o.id} className="p-4 font-bold text-navy tabular-nums">
                  {o.value}
                  {items.length > 1 && o.investmentValueNum === minVal ? bestBadge : null}
                </td>
              ))}
            </tr>
            <tr>
              <th className="bg-section p-4 font-semibold text-navy">{t("rows.roi")}</th>
              {items.map((o) => (
                <td key={o.id} className="p-4 font-semibold tabular-nums">
                  {o.estRoiPercent}%
                  {items.length > 1 && o.estRoiPercent === maxRoi ? bestBadge : null}
                </td>
              ))}
            </tr>
            <tr>
              <th className="bg-section p-4 font-semibold text-navy">{t("rows.payback")}</th>
              {items.map((o) => (
                <td key={o.id} className="p-4 font-semibold tabular-nums">
                  {t("years", { value: formatNumber(o.paybackYears, locale) })}
                  {items.length > 1 && o.paybackYears === minPayback ? bestBadge : null}
                </td>
              ))}
            </tr>
            <tr>
              <th className="bg-section p-4 font-semibold text-navy">{t("rows.land")}</th>
              {items.map((o) => (
                <td key={o.id} className="p-4 tabular-nums">
                  {o.landAreaHa !== null
                    ? t("hectares", { value: formatNumber(o.landAreaHa, locale) })
                    : t("na")}
                </td>
              ))}
            </tr>
            <tr>
              <th className="bg-section p-4 font-semibold text-navy">{t("rows.jobs")}</th>
              {items.map((o) => (
                <td key={o.id} className="p-4 tabular-nums">
                  {o.jobsEstimate !== null
                    ? t("people", { value: formatNumber(o.jobsEstimate, locale) })
                    : t("na")}
                  {items.length > 1 && maxJobs > 0 && o.jobsEstimate === maxJobs ? bestBadge : null}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-text-2">
          {t("disclaimer")} {t("shareHint")}
        </p>
        <div className="flex items-center gap-3">
          {copied ? (
            <span role="status" className="text-xs font-semibold text-icon-green">
              {t("linkCopied")}
            </span>
          ) : null}
          <Button type="button" variant="outline" size="sm" onClick={copyShareLink}>
            {copied ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
            {t("copyLink")}
          </Button>
        </div>
      </div>
    </div>
  );
}
