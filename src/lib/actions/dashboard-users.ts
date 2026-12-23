"use server";

import type { Role } from "@/generated/prisma/client";
import { revalidatePath } from "next/cache";
import { hasLocale } from "next-intl";
import { z } from "zod";
import { routing } from "@/i18n/routing";
import { writeAudit } from "@/lib/audit";
import { getCurrentUser } from "@/lib/auth/session";
import { issueToken } from "@/lib/auth/tokens";
import { sendAuthEmail } from "@/lib/inquiry-mail";
import { appUrl } from "@/lib/mail";
import { prisma } from "@/lib/prisma";

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return null;
  return user;
}

export type InviteUserState = {
  status: "idle" | "ok" | "duplicate" | "agencyRequired" | "error";
  resetUrl?: string;
};

export async function inviteStaffUserAction(
  _prev: InviteUserState,
  formData: FormData,
): Promise<InviteUserState> {
  const admin = await requireAdmin();
  if (!admin) return { status: "error" };

  const rawLocale = formData.get("locale");
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;

  const schema = z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().toLowerCase().email().max(190),
    role: z.enum(["DINAS", "ADMIN"]),
    agencyId: z.string().optional(),
  });
  const parsed = schema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    role: formData.get("role"),
    agencyId: String(formData.get("agencyId") ?? ""),
  });
  if (!parsed.success) return { status: "error" };

  const d = parsed.data;
  const agencyId = d.agencyId ? Number(d.agencyId) : null;
  if (d.role === "DINAS" && (!agencyId || !Number.isInteger(agencyId))) {
    return { status: "agencyRequired" };
  }

  const existing = await prisma.user.findUnique({ where: { email: d.email }, select: { id: true } });
  if (existing) return { status: "duplicate" };

  const user = await prisma.user.create({
    data: {
      name: d.name,
      email: d.email,
      role: d.role as Role,
      agencyId: d.role === "DINAS" ? agencyId : null,
      isActive: true,
    },
    select: { id: true },
  });

  const rawToken = await issueToken("reset", d.email, INVITE_TTL_MS);
  const resetUrl = appUrl(
    `${locale === "en" ? "/en" : ""}/reset-password?token=${encodeURIComponent(rawToken)}`,
  );
  await sendAuthEmail({ to: d.email, name: d.name, locale, kind: "invite", actionUrl: resetUrl });
  await writeAudit({
    actorId: admin.id,
    action: "user.create",
    entityType: "user",
    entityId: user.id,
    metadata: { role: d.role, agencyId },
  });

  revalidatePath("/dashboard/pengguna");
  revalidatePath("/en/dashboard/pengguna");
  return { status: "ok", resetUrl };
}

export async function updateUserRoleAction(formData: FormData) {
  const admin = await requireAdmin();
  if (!admin) return { ok: false as const, error: "forbidden" };

  const userId = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "") as Role;
  const rawAgency = String(formData.get("agencyId") ?? "");
  const agencyId = rawAgency ? Number(rawAgency) : null;

  if (!userId || !["INVESTOR", "DINAS", "ADMIN"].includes(role)) return { ok: false as const };
  if (userId === admin.id && role !== "ADMIN") return { ok: false as const, error: "self" };
  if (role === "DINAS" && (!agencyId || !Number.isInteger(agencyId))) {
    return { ok: false as const, error: "agency" };
  }

  const target = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, isActive: true } });
  if (!target) return { ok: false as const };

  if (target.role === "ADMIN" && role !== "ADMIN") {
    const activeAdmins = await prisma.user.count({ where: { role: "ADMIN", isActive: true } });
    if (activeAdmins <= 1) return { ok: false as const, error: "lastAdmin" };
  }

  await prisma.user.update({
    where: { id: userId },
    data: { role, agencyId: role === "DINAS" ? agencyId : null },
  });
  await writeAudit({
    actorId: admin.id,
    action: "user.role_change",
    entityType: "user",
    entityId: userId,
    metadata: { from: target.role, to: role, agencyId },
  });
  revalidatePath("/dashboard/pengguna");
  revalidatePath("/en/dashboard/pengguna");
  return { ok: true as const };
}

export async function toggleUserActiveAction(userId: string) {
  const admin = await requireAdmin();
  if (!admin || userId === admin.id) return { ok: false as const, error: "self" };

  const target = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, isActive: true } });
  if (!target) return { ok: false as const };

  if (target.role === "ADMIN" && target.isActive) {
    const activeAdmins = await prisma.user.count({ where: { role: "ADMIN", isActive: true } });
    if (activeAdmins <= 1) return { ok: false as const, error: "lastAdmin" };
  }

  const next = !target.isActive;
  await prisma.user.update({ where: { id: userId }, data: { isActive: next } });
  await writeAudit({
    actorId: admin.id,
    action: next ? "user.activate" : "user.deactivate",
    entityType: "user",
    entityId: userId,
  });
  revalidatePath("/dashboard/pengguna");
  revalidatePath("/en/dashboard/pengguna");
  return { ok: true as const };
}
