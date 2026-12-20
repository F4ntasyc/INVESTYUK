"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { ConfirmButton } from "@/components/dashboard/ui/confirm-button";
import { EmptyState } from "@/components/dashboard/ui/empty-state";
import { StatusBadge } from "@/components/dashboard/ui/status-badge";
import { Button } from "@/components/ui/button";
import {
  processDeletionRequestAction,
  rejectDeletionRequestAction,
} from "@/lib/actions/dashboard-deletion";
import type { DeletionStatus } from "@/generated/prisma/client";

export function DeletionManager({
  requests,
}: {
  requests: {
    id: number;
    email: string;
    trackingCode: string | null;
    status: DeletionStatus;
    requestedAt: string;
  }[];
}) {
  const t = useTranslations("dashboardAdmin.deletion");
  const tc = useTranslations("dashboard.common");
  const ts = useTranslations("dashboard.statuses");
  const locale = useLocale();
  const [busy, startTransition] = useTransition();

  const dateFmt = new Intl.DateTimeFormat(locale === "en" ? "en-US" : "id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  if (requests.length === 0) {
    return <EmptyState title={t("empty")} />;
  }

  return (
    <div className="overflow-x-auto rounded-card border border-border bg-white shadow-card">
      <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-border bg-section text-xs font-semibold uppercase text-text-2">
            <th className="p-4">{t("colEmail")}</th>
            <th className="p-4">{t("colCode")}</th>
            <th className="p-4">{t("colStatus")}</th>
            <th className="p-4">{t("colDate")}</th>
            <th className="p-4 text-right">{tc("actions")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {requests.map((r) => (
            <tr key={r.id}>
              <td className="p-4 font-medium text-navy">{r.email}</td>
              <td className="p-4 font-mono text-xs text-text-2">{r.trackingCode ?? "—"}</td>
              <td className="p-4">
                <StatusBadge status={r.status} label={ts(r.status)} />
              </td>
              <td className="p-4 text-xs text-text-2 tabular-nums">
                {dateFmt.format(new Date(r.requestedAt))}
              </td>
              <td className="p-4 text-right">
                {r.status === "PENDING" ? (
                  <div className="inline-flex items-center gap-2">
                    <ConfirmButton
                      label={t("process")}
                      confirmLabel={tc("confirm")}
                      cancelLabel={tc("cancel")}
                      disabled={busy}
                      onConfirm={() =>
                        startTransition(() => processDeletionRequestAction(r.id, locale))
                      }
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        startTransition(() => rejectDeletionRequestAction(r.id, locale))
                      }
                    >
                      {t("reject")}
                    </Button>
                  </div>
                ) : (
                  <span className="text-xs text-text-2">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
