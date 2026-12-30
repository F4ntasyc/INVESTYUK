import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { getClientIp, hashIp } from "@/lib/client-ip";
import { prisma } from "@/lib/prisma";
import { ALAMAT_TIDAK_DIKETAHUI } from "@/lib/rate-limit";

type AuditInput = {
  actorId?: string | null;
  /** mis. "inquiry.contact_view", "inquiry.status_change", "opportunity.update" */
  action: string;
  entityType: string;
  entityId?: string | number | null;
  metadata?: Prisma.InputJsonValue;
};

/** Catat audit log. Tidak pernah melempar error ke alur utama. */
export async function writeAudit(input: AuditInput) {
  try {
    let ipHash: string | null = null;
    try {
      const ip = await getClientIp();
      if (ip !== ALAMAT_TIDAK_DIKETAHUI) ipHash = hashIp(ip);
    } catch {
      /* di luar konteks request */
    }
    await prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId != null ? String(input.entityId) : null,
        metadata: input.metadata,
        ipHash,
      },
    });
  } catch (error) {
    console.error("[audit]", error);
  }
}
