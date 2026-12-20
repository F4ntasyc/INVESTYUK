"use client";

import { useLocale, useTranslations } from "next-intl";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { ConfirmButton } from "@/components/dashboard/ui/confirm-button";
import { EmptyState } from "@/components/dashboard/ui/empty-state";
import { FlashBanner } from "@/components/dashboard/ui/flash-banner";
import { StatusBadge } from "@/components/dashboard/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  inviteStaffUserAction,
  toggleUserActiveAction,
  updateUserRoleAction,
  type InviteUserState,
} from "@/lib/actions/dashboard-users";
import type { Role } from "@/generated/prisma/client";

type Props = {
  currentUserId: string;
  users: {
    id: string;
    name: string | null;
    email: string;
    role: Role;
    agencyId: number | null;
    isActive: boolean;
    agencyName: string | null;
  }[];
  agencies: { id: number; name: string }[];
};

export function UsersManager({ currentUserId, users, agencies }: Props) {
  const t = useTranslations("dashboardAdmin.users");
  const tc = useTranslations("dashboard.common");
  const locale = useLocale();
  const [inviteState, inviteAction, inviting] = useActionState<InviteUserState, FormData>(
    inviteStaffUserAction,
    { status: "idle" },
  );
  const inviteFormRef = useRef<HTMLFormElement>(null);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [busy, startTransition] = useTransition();

  useEffect(() => {
    if (inviteState.status === "ok") {
      inviteFormRef.current?.reset();
    }
  }, [inviteState]);

  return (
    <div className="space-y-6">
      <form
        ref={inviteFormRef}
        action={inviteAction}
        className="space-y-4 rounded-card border border-border bg-white p-6 shadow-card"
      >
        <input type="hidden" name="locale" value={locale} />
        <h2 className="text-lg font-bold text-navy">{t("inviteTitle")}</h2>

        {inviteState.status === "ok" && inviteState.resetUrl ? (
          <div className="space-y-1 rounded-xl bg-tint-green/60 p-4 text-sm text-navy">
            <p className="font-semibold text-icon-green">{tc("saved")}</p>
            <p className="text-xs text-text-2">{t("inviteLinkLabel")}</p>
            <p className="font-mono text-xs break-all">{inviteState.resetUrl}</p>
          </div>
        ) : null}
        {inviteState.status === "duplicate" ? <FlashBanner tone="error" message={t("duplicateEmail")} /> : null}
        {inviteState.status === "agencyRequired" ? <FlashBanner tone="error" message={t("agencyRequired")} /> : null}
        {inviteState.status === "error" ? <FlashBanner tone="error" message={tc("error")} /> : null}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Input name="name" placeholder={t("name")} required />
          <Input name="email" type="email" placeholder={t("email")} required />
          <select name="role" className="h-11 rounded-full border border-input bg-white px-4 text-sm">
            <option value="DINAS">DINAS</option>
            <option value="ADMIN">ADMIN</option>
          </select>
          <select name="agencyId" className="h-11 rounded-full border border-input bg-white px-4 text-sm">
            <option value="">{t("agency")}</option>
            {agencies.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" disabled={inviting}>
          {t("inviteSubmit")}
        </Button>
      </form>

      {msg ? <FlashBanner tone={msg.tone} message={msg.text} /> : null}

      {users.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <div className="overflow-x-auto rounded-card border border-border bg-white shadow-card">
          <table className="w-full min-w-[48rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-section text-xs font-semibold uppercase text-text-2">
                <th className="p-4">{t("colUser")}</th>
                <th className="p-4">{t("colRole")}</th>
                <th className="p-4">{t("colStatus")}</th>
                <th className="p-4 text-right">{tc("actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="p-4">
                    <p className="font-semibold text-navy">{u.name || "—"}</p>
                    <p className="text-xs text-text-2">{u.email}</p>
                    {u.agencyName ? (
                      <p className="text-xs text-text-2">{u.agencyName}</p>
                    ) : null}
                  </td>
                  <td className="p-4">
                    <form
                      action={(fd) =>
                        startTransition(async () => {
                          const res = await updateUserRoleAction(fd);
                          setMsg(
                            res.ok
                              ? { tone: "success", text: tc("saved") }
                              : {
                                  tone: "error",
                                  text:
                                    res.error === "self"
                                      ? t("cannotSelfError")
                                      : res.error === "lastAdmin"
                                        ? t("lastAdminError")
                                        : res.error === "agency"
                                          ? t("agencyRequired")
                                          : tc("error"),
                                },
                          );
                        })
                      }
                      className="flex flex-wrap items-center gap-2"
                    >
                      <input type="hidden" name="userId" value={u.id} />
                      <select
                        name="role"
                        defaultValue={u.role}
                        className="h-9 rounded-full border border-input bg-white px-3 text-xs"
                      >
                        <option value="INVESTOR">INVESTOR</option>
                        <option value="DINAS">DINAS</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                      <select
                        name="agencyId"
                        defaultValue={u.agencyId ?? ""}
                        className="h-9 max-w-44 rounded-full border border-input bg-white px-3 text-xs"
                      >
                        <option value="">—</option>
                        {agencies.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                      <Button type="submit" variant="outline" size="sm" disabled={busy}>
                        {tc("save")}
                      </Button>
                    </form>
                  </td>
                  <td className="p-4">
                    <StatusBadge
                      status={u.isActive ? "PUBLISHED" : "REJECTED"}
                      label={u.isActive ? t("active") : t("inactive")}
                    />
                  </td>
                  <td className="p-4 text-right">
                    {u.id !== currentUserId ? (
                      <ConfirmButton
                        label={t("toggleActive")}
                        confirmLabel={tc("confirm")}
                        cancelLabel={tc("cancel")}
                        variant="outline"
                        disabled={busy}
                        onConfirm={() =>
                          startTransition(async () => {
                            const res = await toggleUserActiveAction(u.id);
                            setMsg(
                              res.ok
                                ? { tone: "success", text: tc("saved") }
                                : {
                                    tone: "error",
                                    text: res.error === "lastAdmin" ? t("lastAdminError") : tc("error"),
                                  },
                            );
                          })
                        }
                      />
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
