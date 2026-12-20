"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writeAudit } from "@/lib/audit";
import { createSession, getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export type ProfileState = { status: "idle" | "ok" | "error" };

const profileSchema = z.object({ name: z.string().trim().min(2).max(100) });

export async function updateProfileAction(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error" };

  const parsed = profileSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { status: "error" };

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { name: parsed.data.name },
    select: { id: true, name: true, email: true, role: true, agencyId: true },
  });
  await createSession(updated);
  await writeAudit({
    actorId: user.id,
    action: "account.profile_update",
    entityType: "user",
    entityId: user.id,
  });
  revalidatePath("/akun");
  revalidatePath("/en/akun");
  return { status: "ok" };
}

export type PasswordState = { status: "idle" | "ok" | "wrong" | "error" };

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(200),
    newPassword: z.string().min(10).max(200),
    confirmPassword: z.string().min(1).max(200),
  })
  .refine((d) => d.newPassword === d.confirmPassword, { path: ["confirmPassword"] });

export async function changePasswordAction(
  _prev: PasswordState,
  formData: FormData,
): Promise<PasswordState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error" };

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return { status: "error" };

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  if (!dbUser?.passwordHash) return { status: "error" };

  const ok = await bcrypt.compare(parsed.data.currentPassword, dbUser.passwordHash);
  if (!ok) return { status: "wrong" };

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
  await writeAudit({
    actorId: user.id,
    action: "account.password_change",
    entityType: "user",
    entityId: user.id,
  });
  return { status: "ok" };
}

const mergeIdsSchema = z.array(z.number().int().positive()).max(100);

/** Menggabungkan peluang tersimpan tamu dari localStorage ke database (FR-PUB-12). */
export async function mergeSavedAction(rawIds: number[]): Promise<{ merged: number }> {
  const user = await getCurrentUser();
  if (!user) return { merged: 0 };

  const parsed = mergeIdsSchema.safeParse(rawIds);
  if (!parsed.success || parsed.data.length === 0) return { merged: 0 };

  const uniqueIds = Array.from(new Set(parsed.data));
  const published = await prisma.opportunity.findMany({
    where: { id: { in: uniqueIds }, status: "PUBLISHED" },
    select: { id: true },
  });
  if (published.length === 0) return { merged: 0 };

  const res = await prisma.savedOpportunity.createMany({
    data: published.map((o) => ({ userId: user.id, opportunityId: o.id })),
    skipDuplicates: true,
  });
  if (res.count > 0) {
    revalidatePath("/akun");
    revalidatePath("/en/akun");
  }
  return { merged: res.count };
}

export async function removeSavedAction(opportunityId: number): Promise<void> {
  const user = await getCurrentUser();
  if (!user || !Number.isInteger(opportunityId) || opportunityId <= 0) return;

  await prisma.savedOpportunity.deleteMany({
    where: { userId: user.id, opportunityId },
  });
  revalidatePath("/akun");
  revalidatePath("/en/akun");
}
