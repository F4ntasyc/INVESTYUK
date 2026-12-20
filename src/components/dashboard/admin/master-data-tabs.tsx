"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { ConfirmButton } from "@/components/dashboard/ui/confirm-button";
import { FlashBanner } from "@/components/dashboard/ui/flash-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  deleteAgencyAction,
  deleteDistrictAction,
  deleteSectorAction,
  saveAgencyAction,
  saveDistrictAction,
  saveSectorAction,
} from "@/lib/actions/dashboard-master";

type AgencyRow = {
  id: number;
  nameId: string;
  nameEn: string;
  email: string | null;
  phone: string | null;
  _count: { sectors: number; users: number; inquiries: number };
};

type SectorRow = {
  id: number;
  slug: string;
  nameId: string;
  nameEn: string;
  descriptionId: string;
  descriptionEn: string;
  icon: string | null;
  color: string | null;
  sortOrder: number;
  agencyId: number;
  agency: { nameId: string; nameEn: string };
  _count: { opportunities: number };
};

type DistrictRow = {
  id: number;
  slug: string;
  name: string;
  latitude: number;
  longitude: number;
  opportunityCount: number;
};

type Props = {
  agencies: AgencyRow[];
  sectors: SectorRow[];
  districts: DistrictRow[];
};

const COLORS = ["green", "purple", "blue", "orange", "pink", "teal", "indigo"] as const;

export function MasterDataTabs({ agencies, sectors, districts }: Props) {
  const t = useTranslations("dashboardAdmin.master");
  const tc = useTranslations("dashboard.common");
  const en = useLocale() === "en";
  const [tab, setTab] = useState<"sectors" | "districts" | "agencies">("sectors");
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [busy, startTransition] = useTransition();

  const [editingSector, setEditingSector] = useState<SectorRow | null>(null);
  const [editingDistrict, setEditingDistrict] = useState<DistrictRow | null>(null);
  const [editingAgency, setEditingAgency] = useState<AgencyRow | null>(null);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {(["sectors", "districts", "agencies"] as const).map((k) => (
          <Button
            key={k}
            type="button"
            variant={tab === k ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setTab(k);
              setMsg(null);
            }}
          >
            {k === "sectors" ? t("tabSectors") : k === "districts" ? t("tabDistricts") : t("tabAgencies")}
          </Button>
        ))}
      </div>

      {msg ? <FlashBanner tone={msg.tone} message={msg.text} /> : null}

      {tab === "sectors" ? (
        <div className="space-y-5">
          <form
            key={`sector-${editingSector?.id ?? "new"}`}
            action={(fd) =>
              startTransition(async () => {
                const res = await saveSectorAction(fd);
                if (res.ok) {
                  setEditingSector(null);
                  setMsg({ tone: "success", text: tc("saved") });
                } else {
                  setMsg({ tone: "error", text: tc("error") });
                }
              })
            }
            className="grid gap-3 rounded-card border border-border bg-white p-5 shadow-card sm:grid-cols-2 lg:grid-cols-3"
          >
            {editingSector ? <input type="hidden" name="id" value={editingSector.id} /> : null}
            <h2 className="text-sm font-bold text-navy sm:col-span-2 lg:col-span-3">
              {editingSector ? t("editSector") : t("addSector")}
            </h2>
            <Input name="slug" defaultValue={editingSector?.slug ?? ""} placeholder={t("slug")} required className="font-mono" />
            <Input name="nameId" defaultValue={editingSector?.nameId ?? ""} placeholder={t("nameId")} required />
            <Input name="nameEn" defaultValue={editingSector?.nameEn ?? ""} placeholder={t("nameEn")} required />
            <Input name="descriptionId" defaultValue={editingSector?.descriptionId ?? ""} placeholder={t("descId")} required />
            <Input name="descriptionEn" defaultValue={editingSector?.descriptionEn ?? ""} placeholder={t("descEn")} required />
            <select
              name="color"
              defaultValue={editingSector?.color ?? "blue"}
              className="h-11 rounded-full border border-input bg-white px-4 text-sm"
            >
              {COLORS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              name="agencyId"
              defaultValue={editingSector?.agencyId ?? agencies[0]?.id}
              required
              className="h-11 rounded-full border border-input bg-white px-4 text-sm"
            >
              {agencies.map((a) => (
                <option key={a.id} value={a.id}>{en ? a.nameEn : a.nameId}</option>
              ))}
            </select>
            <Input name="icon" defaultValue={editingSector?.icon ?? "Building2"} placeholder={t("icon")} />
            <Input name="sortOrder" type="number" defaultValue={editingSector?.sortOrder ?? sectors.length + 1} placeholder={t("sortOrder")} />
            <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-3">
              <Button type="submit" disabled={busy}>
                {editingSector ? tc("save") : t("addSector")}
              </Button>
              {editingSector ? (
                <Button type="button" variant="outline" onClick={() => setEditingSector(null)}>
                  {tc("cancel")}
                </Button>
              ) : null}
            </div>
          </form>

          <div className="overflow-x-auto rounded-card border border-border bg-white shadow-card">
            <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-section text-xs uppercase text-text-2">
                  <th className="p-3">{en ? t("nameEn") : t("nameId")}</th>
                  <th className="p-3">{t("slug")}</th>
                  <th className="p-3">{t("agencyCol")}</th>
                  <th className="p-3">{t("oppCountCol")}</th>
                  <th className="p-3">{t("color")}</th>
                  <th className="p-3 text-right">{tc("actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sectors.map((s) => (
                  <tr key={s.id} className="hover:bg-section/50">
                    <td className="p-3 font-semibold text-navy">{en ? s.nameEn : s.nameId}</td>
                    <td className="p-3 font-mono text-xs text-text-2">{s.slug}</td>
                    <td className="p-3 text-xs text-text-2">{en ? s.agency.nameEn : s.agency.nameId}</td>
                    <td className="p-3 text-xs tabular-nums">{s._count.opportunities}</td>
                    <td className="p-3 text-xs">{s.color}</td>
                    <td className="p-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => setEditingSector(s)}
                        >
                          {tc("edit")}
                        </Button>
                        <ConfirmButton
                          label={tc("delete")}
                          confirmLabel={tc("confirm")}
                          cancelLabel={tc("cancel")}
                          disabled={busy}
                          onConfirm={() =>
                            startTransition(async () => {
                              const res = await deleteSectorAction(s.id);
                              setMsg(
                                res.ok
                                  ? { tone: "success", text: tc("saved") }
                                  : { tone: "error", text: res.error === "inUse" ? t("inUseError") : tc("error") },
                              );
                            })
                          }
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {tab === "districts" ? (
        <div className="space-y-5">
          <form
            key={`district-${editingDistrict?.id ?? "new"}`}
            action={(fd) =>
              startTransition(async () => {
                const res = await saveDistrictAction(fd);
                if (res.ok) {
                  setEditingDistrict(null);
                  setMsg({ tone: "success", text: tc("saved") });
                } else {
                  setMsg({ tone: "error", text: tc("error") });
                }
              })
            }
            className="grid gap-3 rounded-card border border-border bg-white p-5 shadow-card sm:grid-cols-2 lg:grid-cols-4"
          >
            {editingDistrict ? <input type="hidden" name="id" value={editingDistrict.id} /> : null}
            <h2 className="text-sm font-bold text-navy sm:col-span-2 lg:col-span-4">
              {editingDistrict ? t("editDistrict") : t("addDistrict")}
            </h2>
            <Input name="slug" defaultValue={editingDistrict?.slug ?? ""} placeholder={t("slug")} required className="font-mono" />
            <Input name="name" defaultValue={editingDistrict?.name ?? ""} placeholder={t("nameId")} required />
            <Input name="latitude" type="number" step="0.000001" defaultValue={editingDistrict?.latitude ?? ""} placeholder={t("latitude")} required />
            <Input name="longitude" type="number" step="0.000001" defaultValue={editingDistrict?.longitude ?? ""} placeholder={t("longitude")} required />
            <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
              <Button type="submit" disabled={busy}>
                {editingDistrict ? tc("save") : t("addDistrict")}
              </Button>
              {editingDistrict ? (
                <Button type="button" variant="outline" onClick={() => setEditingDistrict(null)}>
                  {tc("cancel")}
                </Button>
              ) : null}
            </div>
          </form>

          <div className="overflow-x-auto rounded-card border border-border bg-white shadow-card">
            <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-section text-xs uppercase text-text-2">
                  <th className="p-3">{t("nameId")}</th>
                  <th className="p-3">{t("slug")}</th>
                  <th className="p-3">{t("coordsCol")}</th>
                  <th className="p-3">{t("oppCountCol")}</th>
                  <th className="p-3 text-right">{tc("actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {districts.map((d) => (
                  <tr key={d.id} className="hover:bg-section/50">
                    <td className="p-3 font-semibold text-navy">{d.name}</td>
                    <td className="p-3 font-mono text-xs text-text-2">{d.slug}</td>
                    <td className="p-3 font-mono text-xs tabular-nums">
                      {d.latitude}, {d.longitude}
                    </td>
                    <td className="p-3 text-xs tabular-nums">{d.opportunityCount}</td>
                    <td className="p-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => setEditingDistrict(d)}
                        >
                          {tc("edit")}
                        </Button>
                        <ConfirmButton
                          label={tc("delete")}
                          confirmLabel={tc("confirm")}
                          cancelLabel={tc("cancel")}
                          disabled={busy}
                          onConfirm={() =>
                            startTransition(async () => {
                              const res = await deleteDistrictAction(d.id);
                              setMsg(
                                res.ok
                                  ? { tone: "success", text: tc("saved") }
                                  : { tone: "error", text: res.error === "inUse" ? t("inUseError") : tc("error") },
                              );
                            })
                          }
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {tab === "agencies" ? (
        <div className="space-y-5">
          <form
            key={`agency-${editingAgency?.id ?? "new"}`}
            action={(fd) =>
              startTransition(async () => {
                const res = await saveAgencyAction(fd);
                if (res.ok) {
                  setEditingAgency(null);
                  setMsg({ tone: "success", text: tc("saved") });
                } else {
                  setMsg({ tone: "error", text: tc("error") });
                }
              })
            }
            className="grid gap-3 rounded-card border border-border bg-white p-5 shadow-card sm:grid-cols-2"
          >
            {editingAgency ? <input type="hidden" name="id" value={editingAgency.id} /> : null}
            <h2 className="text-sm font-bold text-navy sm:col-span-2">
              {editingAgency ? t("editAgency") : t("addAgency")}
            </h2>
            <Input name="nameId" defaultValue={editingAgency?.nameId ?? ""} placeholder={t("nameId")} required />
            <Input name="nameEn" defaultValue={editingAgency?.nameEn ?? ""} placeholder={t("nameEn")} required />
            <Input name="email" type="email" defaultValue={editingAgency?.email ?? ""} placeholder={t("email")} />
            <Input name="phone" defaultValue={editingAgency?.phone ?? ""} placeholder={t("phone")} />
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <Button type="submit" disabled={busy}>
                {editingAgency ? tc("save") : t("addAgency")}
              </Button>
              {editingAgency ? (
                <Button type="button" variant="outline" onClick={() => setEditingAgency(null)}>
                  {tc("cancel")}
                </Button>
              ) : null}
            </div>
          </form>

          <div className="overflow-x-auto rounded-card border border-border bg-white shadow-card">
            <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-section text-xs uppercase text-text-2">
                  <th className="p-3">{en ? t("nameEn") : t("nameId")}</th>
                  <th className="p-3">{t("email")}</th>
                  <th className="p-3">{t("phone")}</th>
                  <th className="p-3 text-right">{tc("actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {agencies.map((a) => (
                  <tr key={a.id} className="hover:bg-section/50">
                    <td className="p-3 font-semibold text-navy">{en ? a.nameEn : a.nameId}</td>
                    <td className="p-3 text-xs text-text-2">{a.email ?? "—"}</td>
                    <td className="p-3 text-xs text-text-2">{a.phone ?? "—"}</td>
                    <td className="p-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => setEditingAgency(a)}
                        >
                          {tc("edit")}
                        </Button>
                        <ConfirmButton
                          label={tc("delete")}
                          confirmLabel={tc("confirm")}
                          cancelLabel={tc("cancel")}
                          disabled={busy}
                          onConfirm={() =>
                            startTransition(async () => {
                              const res = await deleteAgencyAction(a.id);
                              setMsg(
                                res.ok
                                  ? { tone: "success", text: tc("saved") }
                                  : { tone: "error", text: res.error === "inUse" ? t("inUseError") : tc("error") },
                              );
                            })
                          }
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
