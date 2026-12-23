"use server";

import type { InquiryStatus } from "@/generated/prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writeAudit } from "@/lib/audit";
import { getCurrentUser, STAFF_ROLES } from "@/lib/auth/session";
import { canManageInquiry } from "@/lib/data/dashboard-scope";
import { isAllowedStatusTransition } from "@/lib/data/inquiry-rules";
import { sendInquiryUpdateEmail } from "@/lib/inquiry-mail";
import { prisma } from "@/lib/prisma";

async function loadAuthorizedInquiry(inquiryId: number) {
  const user = await getCurrentUser();
  if (!user || !STAFF_ROLES.includes(user.role)) return null;

  const inq = await prisma.inquiry.findUnique({
    where: { id: inquiryId },
    include: { opportunity: { select: { sector: { select: { agencyId: true } } } } },
  });
  if (!inq) return null;
  if (
    !canManageInquiry(user, {
      assignedAgencyId: inq.assignedAgencyId,
      opportunitySectorAgencyId: inq.opportunity?.sector.agencyId ?? null,
    })
  ) {
    return null;
  }
  return { user, inq };
}

/** Pembukaan kontak lengkap hanya via aksi eksplisit dan selalu dicatat di AuditLog. */
export async function revealInquiryContactAction(inquiryId: number): Promise<
  | { ok: true; email: string; phone: string | null; organization: string | null }
  | { ok: false }
> {
  const auth = await loadAuthorizedInquiry(inquiryId);
  if (!auth || auth.inq.anonymizedAt) return { ok: false };

  await writeAudit({
    actorId: auth.user.id,
    action: "inquiry.contact_view",
    entityType: "inquiry",
    entityId: auth.inq.id,
    metadata: { trackingCode: auth.inq.trackingCode },
  });

  return {
    ok: true,
    email: auth.inq.email,
    phone: auth.inq.phone,
    organization: auth.inq.organization,
  };
}

export async function assignInquiryAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return { ok: false as const };

  const inquiryId = Number(formData.get("inquiryId"));
  const rawAgency = formData.get("agencyId");
  const agencyId = rawAgency && rawAgency !== "" ? Number(rawAgency) : null;
  if (!Number.isInteger(inquiryId)) return { ok: false as const };
  if (agencyId !== null) {
    if (!Number.isInteger(agencyId) || agencyId <= 0) return { ok: false as const };
    const exists = await prisma.agency.findUnique({ where: { id: agencyId }, select: { id: true } });
    if (!exists) return { ok: false as const };
  }

  await prisma.$transaction([
    prisma.inquiry.update({
      where: { id: inquiryId },
      data: { assignedAgencyId: agencyId },
    }),
    prisma.inquiryEvent.create({
      data: {
        inquiryId,
        type: "ASSIGNED",
        isPublic: true,
        actorId: user.id,
      },
    }),
  ]);
  await writeAudit({
    actorId: user.id,
    action: "inquiry.assign",
    entityType: "inquiry",
    entityId: inquiryId,
    metadata: { agencyId },
  });
  revalidatePath(`/dashboard/inquiry/${inquiryId}`);
  revalidatePath(`/en/dashboard/inquiry/${inquiryId}`);
  revalidatePath("/dashboard/inquiry");
  revalidatePath("/en/dashboard/inquiry");
  return { ok: true as const };
}

export async function updateInquiryStatusAction(formData: FormData) {
  const inquiryId = Number(formData.get("inquiryId"));
  const nextStatus = String(formData.get("status")) as InquiryStatus;
  if (!["NEW", "IN_PROGRESS", "REPLIED", "DONE"].includes(nextStatus)) {
    return { ok: false as const, error: "invalid" };
  }

  const auth = await loadAuthorizedInquiry(inquiryId);
  if (!auth) return { ok: false as const, error: "forbidden" };

  if (!isAllowedStatusTransition(auth.inq.status, nextStatus, auth.user.role)) {
    return { ok: false as const, error: "transition" };
  }

  await prisma.$transaction([
    prisma.inquiry.update({
      where: { id: inquiryId },
      data: {
        status: nextStatus,
        closedAt: nextStatus === "DONE" ? new Date() : null,
      },
    }),
    prisma.inquiryEvent.create({
      data: {
        inquiryId,
        type: "STATUS_CHANGED",
        fromStatus: auth.inq.status,
        toStatus: nextStatus,
        isPublic: true,
        actorId: auth.user.id,
      },
    }),
  ]);

  await writeAudit({
    actorId: auth.user.id,
    action: "inquiry.status_change",
    entityType: "inquiry",
    entityId: inquiryId,
    metadata: { from: auth.inq.status, to: nextStatus },
  });

  if (!auth.inq.anonymizedAt) {
    await sendInquiryUpdateEmail({
      to: auth.inq.email,
      name: auth.inq.name,
      trackingCode: auth.inq.trackingCode,
      locale: auth.inq.locale === "en" ? "en" : "id",
      kind: "status",
      status: nextStatus,
    });
  }

  revalidatePath(`/dashboard/inquiry/${inquiryId}`);
  revalidatePath(`/en/dashboard/inquiry/${inquiryId}`);
  revalidatePath("/dashboard/inquiry");
  revalidatePath("/en/dashboard/inquiry");
  return { ok: true as const };
}

const textSchema = z.string().trim().min(2).max(2000);

export async function replyInquiryAction(formData: FormData) {
  const inquiryId = Number(formData.get("inquiryId"));
  const messageParsed = textSchema.safeParse(formData.get("message"));
  if (!Number.isInteger(inquiryId) || !messageParsed.success) {
    return { ok: false as const };
  }
  const auth = await loadAuthorizedInquiry(inquiryId);
  if (!auth) return { ok: false as const };

  const message = messageParsed.data;
  const nextStatus: InquiryStatus = auth.inq.status === "DONE" ? "DONE" : "REPLIED";
  await prisma.$transaction([
    prisma.inquiry.update({
      where: { id: inquiryId },
      data: { status: nextStatus },
    }),
    prisma.inquiryEvent.create({
      data: {
        inquiryId,
        type: "REPLIED",
        fromStatus: auth.inq.status,
        toStatus: nextStatus,
        message,
        isPublic: true,
        actorId: auth.user.id,
      },
    }),
  ]);

  await writeAudit({
    actorId: auth.user.id,
    action: "inquiry.reply",
    entityType: "inquiry",
    entityId: inquiryId,
  });

  if (!auth.inq.anonymizedAt) {
    await sendInquiryUpdateEmail({
      to: auth.inq.email,
      name: auth.inq.name,
      trackingCode: auth.inq.trackingCode,
      locale: auth.inq.locale === "en" ? "en" : "id",
      kind: "reply",
      status: nextStatus,
      message,
    });
  }

  revalidatePath(`/dashboard/inquiry/${inquiryId}`);
  revalidatePath(`/en/dashboard/inquiry/${inquiryId}`);
  revalidatePath("/dashboard/inquiry");
  revalidatePath("/en/dashboard/inquiry");
  return { ok: true as const };
}

export async function addInternalNoteAction(formData: FormData) {
  const inquiryId = Number(formData.get("inquiryId"));
  const messageParsed = textSchema.safeParse(formData.get("message"));
  if (!Number.isInteger(inquiryId) || !messageParsed.success) {
    return { ok: false as const };
  }
  const auth = await loadAuthorizedInquiry(inquiryId);
  if (!auth) return { ok: false as const };

  await prisma.inquiryEvent.create({
    data: {
      inquiryId,
      type: "NOTE",
      message: messageParsed.data,
      isPublic: false,
      actorId: auth.user.id,
    },
  });
  await writeAudit({
    actorId: auth.user.id,
    action: "inquiry.internal_note",
    entityType: "inquiry",
    entityId: inquiryId,
  });

  revalidatePath(`/dashboard/inquiry/${inquiryId}`);
  revalidatePath(`/en/dashboard/inquiry/${inquiryId}`);
  return { ok: true as const };
}
