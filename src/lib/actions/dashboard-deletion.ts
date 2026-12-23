"use server";

import { revalidatePath } from "next/cache";
import { hasLocale } from "next-intl";
import { redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { writeAudit } from "@/lib/audit";
import { getCurrentUser } from "@/lib/auth/session";
import { buildAnonymizedInquiryEmail } from "@/lib/data/inquiry-rules";
import { sendDeletionConfirmEmail } from "@/lib/inquiry-mail";
import { prisma } from "@/lib/prisma";

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return null;
  return user;
}

export async function processDeletionRequestAction(
  requestId: number,
  rawLocale: string,
) {
  const admin = await requireAdmin();
  if (!admin) return;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;

  const req = await prisma.deletionRequest.findUnique({ where: { id: requestId } });
  if (!req || req.status !== "PENDING") return;

  const originalEmail = req.email.trim().toLowerCase();

  await prisma.$transaction(async (tx) => {
    const inquiries = await tx.inquiry.findMany({
      where: {
        email: originalEmail,
        ...(req.trackingCode ? { trackingCode: req.trackingCode } : {}),
        anonymizedAt: null,
      },
      select: { id: true },
    });

    const now = new Date();
    for (const inq of inquiries) {
      await tx.inquiry.update({
        where: { id: inq.id },
        data: {
          name: "Anonim",
          email: buildAnonymizedInquiryEmail(inq.id),
          phone: null,
          organization: null,
          message: "[dihapus atas permintaan pemilik data]",
          userId: null,
          anonymizedAt: now,
        },
      });
    }

    // Jika tidak dibatasi kode tracking tertentu, anonimkan juga akun INVESTOR ber-email sama.
    if (!req.trackingCode) {
      const user = await tx.user.findUnique({
        where: { email: originalEmail },
        select: { id: true, role: true },
      });
      if (user && user.role === "INVESTOR") {
        await tx.savedOpportunity.deleteMany({ where: { userId: user.id } });
        await tx.user.update({
          where: { id: user.id },
          data: {
            name: "Anonim",
            email: `anon-user-${user.id}@anonymized.invalid`,
            passwordHash: null,
            isActive: false,
          },
        });
      }
    }

    await tx.deletionRequest.update({
      where: { id: req.id },
      data: {
        status: "DONE",
        processedAt: now,
        processedBy: admin.id,
      },
    });
  });

  // Kirim email konfirmasi ke alamat asli SETELAH transaksi anonimisasi berhasil commit.
  await sendDeletionConfirmEmail({ to: originalEmail, locale });

  await writeAudit({
    actorId: admin.id,
    action: "deletion_request.process",
    entityType: "deletion_request",
    entityId: req.id,
  });

  revalidatePath("/dashboard/hapus-data");
  revalidatePath("/en/dashboard/hapus-data");
  redirect({ href: { pathname: "/dashboard/hapus-data", query: { flash: "processed" } }, locale });
}

export async function rejectDeletionRequestAction(
  requestId: number,
  rawLocale: string,
) {
  const admin = await requireAdmin();
  if (!admin) return;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;

  const existing = await prisma.deletionRequest.findUnique({
    where: { id: requestId },
    select: { status: true },
  });
  if (!existing || existing.status !== "PENDING") return;

  await prisma.deletionRequest.update({
    where: { id: requestId },
    data: { status: "REJECTED", processedAt: new Date(), processedBy: admin.id },
  });
  await writeAudit({
    actorId: admin.id,
    action: "deletion_request.reject",
    entityType: "deletion_request",
    entityId: requestId,
  });
  revalidatePath("/dashboard/hapus-data");
  revalidatePath("/en/dashboard/hapus-data");
  redirect({ href: { pathname: "/dashboard/hapus-data", query: { flash: "rejected" } }, locale });
}
