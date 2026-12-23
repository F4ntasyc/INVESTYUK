"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

/** Simpan/hapus peluang untuk pengguna yang login. */
export async function toggleSavedAction(
  opportunityId: number,
): Promise<{ ok: boolean; saved: boolean }> {
  const user = await getCurrentUser();
  if (!user || !Number.isInteger(opportunityId) || opportunityId <= 0) {
    return { ok: false, saved: false };
  }

  const existing = await prisma.savedOpportunity.findUnique({
    where: { userId_opportunityId: { userId: user.id, opportunityId } },
    select: { opportunityId: true },
  });

  if (existing) {
    await prisma.savedOpportunity.delete({
      where: { userId_opportunityId: { userId: user.id, opportunityId } },
    });
    revalidatePath("/akun");
    revalidatePath("/en/akun");
    return { ok: true, saved: false };
  }

  const published = await prisma.opportunity.findFirst({
    where: { id: opportunityId, status: "PUBLISHED" },
    select: { id: true },
  });
  if (!published) return { ok: false, saved: false };

  await prisma.savedOpportunity.create({
    data: { userId: user.id, opportunityId },
  });
  revalidatePath("/akun");
  revalidatePath("/en/akun");
  return { ok: true, saved: true };
}
