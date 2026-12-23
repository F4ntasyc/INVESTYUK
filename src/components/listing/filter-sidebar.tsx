"use client";

import { SlidersHorizontal } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { getPathname, Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

type Option = { value: string; label: string };
type ClusterOption = { id: number; label: string };

type Props = {
  sectors: Option[];
  districts: Option[];
  clusters: ClusterOption[];
  current: {
    q: string;
    sectors: string[];
    districts: string[];
    budget?: string;
    minJuta?: string;
    maxJuta?: string;
    clusterId?: string;
    sort: string;
    view: "list" | "peta";
    /** Kunci chip terdeteksi yang diabaikan (parameter URL "abaikan"). */
    ignore?: string[];
    /** Pencarian persis aktif (parameter URL "persis=1"). */
    exact?: boolean;
  };
};

function FilterFormContent({
  sectors,
  districts,
  clusters,
  current,
  onSubmitted,
}: Props & { onSubmitted?: () => void }) {
  const t = useTranslations("listing");
  const locale = useLocale() as Locale;
  const actionPath = getPathname({ href: "/peluang", locale });

  return (
    <form
      action={actionPath}
      method="get"
      onSubmit={onSubmitted}
      className="flex flex-col gap-5"
    >
      {current.q ? <input type="hidden" name="q" value={current.q} /> : null}
      {current.q
        ? (current.ignore ?? []).map((k) => (
            <input key={`ha-${k}`} type="hidden" name="abaikan" value={k} />
          ))
        : null}
      {current.q && current.exact ? <input type="hidden" name="persis" value="1" /> : null}
      {current.sort !== "relevan" ? (
        <input type="hidden" name="urut" value={current.sort} />
      ) : null}
      {current.view === "peta" ? (
        <input type="hidden" name="tampilan" value="peta" />
      ) : null}

      <fieldset className="space-y-2">
        <legend className="text-sm font-bold text-navy">{t("sector")}</legend>
        <div className="space-y-1">
          {sectors.map((s) => (
            <label
              key={s.value}
              className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-sm text-text hover:bg-section"
            >
              <input
                type="checkbox"
                name="sektor"
                value={s.value}
                defaultChecked={current.sectors.includes(s.value)}
                className="size-4 accent-blue"
              />
              <span>{s.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2 border-t border-border pt-4">
        <legend className="text-sm font-bold text-navy">{t("district")}</legend>
        <div className="max-h-52 space-y-1 overflow-y-auto pr-1">
          {districts.map((d) => (
            <label
              key={d.value}
              className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-sm text-text hover:bg-section"
            >
              <input
                type="checkbox"
                name="kecamatan"
                value={d.value}
                defaultChecked={current.districts.includes(d.value)}
                className="size-4 accent-blue"
              />
              <span>{d.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2 border-t border-border pt-4">
        <legend className="text-sm font-bold text-navy">{t("budget")}</legend>
        <div className="space-y-1">
          {[
            { value: "", label: t("budgetAll") },
            { value: "kecil", label: t("budgetSmall") },
            { value: "menengah", label: t("budgetMedium") },
            { value: "besar", label: t("budgetLarge") },
          ].map((opt) => (
            <label
              key={opt.value || "all"}
              className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-sm text-text hover:bg-section"
            >
              <input
                type="radio"
                name="modal"
                value={opt.value}
                defaultChecked={(current.budget ?? "") === opt.value}
                className="size-4 accent-blue"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
        <div className="pt-2">
          <p className="mb-2 text-xs font-medium text-text-2">{t("customRange")}</p>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="f-min" className="sr-only">
                {t("minJuta")}
              </Label>
              <Input
                id="f-min"
                name="min"
                type="number"
                min={0}
                defaultValue={current.minJuta ?? ""}
                placeholder={t("minJuta")}
                className="h-10 rounded-xl px-3 text-sm"
              />
            </div>
            <div>
              <Label htmlFor="f-max" className="sr-only">
                {t("maxJuta")}
              </Label>
              <Input
                id="f-max"
                name="maks"
                type="number"
                min={0}
                defaultValue={current.maxJuta ?? ""}
                placeholder={t("maxJuta")}
                className="h-10 rounded-xl px-3 text-sm"
              />
            </div>
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-2 border-t border-border pt-4">
        <legend className="text-sm font-bold text-navy">{t("cluster")}</legend>
        {clusters.length === 0 ? (
          <p className="text-xs leading-relaxed text-text-2">{t("clusterUnavailable")}</p>
        ) : (
          <div className="space-y-1">
            <label className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-sm text-text hover:bg-section">
              <input
                type="radio"
                name="kelompok"
                value=""
                defaultChecked={!current.clusterId}
                className="size-4 accent-blue"
              />
              <span>{t("clusterAll")}</span>
            </label>
            {clusters.map((c) => (
              <label
                key={c.id}
                className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-sm text-text hover:bg-section"
              >
                <input
                  type="radio"
                  name="kelompok"
                  value={String(c.id)}
                  defaultChecked={current.clusterId === String(c.id)}
                  className="size-4 accent-blue"
                />
                <span>{c.label}</span>
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <div className="flex flex-col gap-2 border-t border-border pt-4">
        <Button type="submit" className="w-full">
          {t("applyFilters")}
        </Button>
        <Button asChild variant="ghost" size="sm" className="w-full">
          <Link href="/peluang">{t("resetFilters")}</Link>
        </Button>
      </div>
    </form>
  );
}

export function FilterSidebar(props: Props) {
  const t = useTranslations("listing");
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Mobile / tablet drawer */}
      <div className="lg:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="sm">
              <SlidersHorizontal aria-hidden />
              {t("openFilters")}
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[min(22rem,100vw)] overflow-y-auto p-5">
            <SheetHeader className="mb-4 p-0">
              <SheetTitle className="font-heading text-lg text-navy">
                {t("filters")}
              </SheetTitle>
            </SheetHeader>
            <FilterFormContent {...props} onSubmitted={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop sticky sidebar */}
      <aside className="hidden lg:block">
        <div className="sticky top-20 rounded-card border border-border bg-white p-5 shadow-card">
          <h2 className="mb-4 flex items-center gap-2 font-heading text-base font-bold text-navy">
            <SlidersHorizontal aria-hidden className="size-4 text-blue" />
            {t("filters")}
          </h2>
          <FilterFormContent {...props} />
        </div>
      </aside>
    </>
  );
}
