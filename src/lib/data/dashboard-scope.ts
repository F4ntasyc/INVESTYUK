import type { Prisma } from "@/generated/prisma/client";
import type { SessionUser } from "@/lib/auth/session";

/** Lingkup where Prisma untuk peluang berdasarkan peran (DINAS hanya sektor binaannya). */
export function opportunityScope(user: SessionUser): Prisma.OpportunityWhereInput {
  if (user.role === "ADMIN") return {};
  if (user.role === "DINAS" && user.agencyId !== null) {
    return { sector: { agencyId: user.agencyId } };
  }
  return { id: -1 };
}

/** Lingkup where Prisma untuk inquiry berdasarkan peran. */
export function inquiryScope(user: SessionUser): Prisma.InquiryWhereInput {
  if (user.role === "ADMIN") return {};
  if (user.role === "DINAS" && user.agencyId !== null) {
    return {
      OR: [
        { assignedAgencyId: user.agencyId },
        { opportunity: { sector: { agencyId: user.agencyId } } },
      ],
    };
  }
  return { id: -1 };
}

export function canManageOpportunity(
  user: SessionUser,
  sectorAgencyId: number,
): boolean {
  if (user.role === "ADMIN") return true;
  if (user.role === "DINAS" && user.agencyId !== null) {
    return user.agencyId === sectorAgencyId;
  }
  return false;
}

export function canManageInquiry(
  user: SessionUser,
  inquiry: {
    assignedAgencyId: number | null;
    opportunitySectorAgencyId: number | null;
  },
): boolean {
  if (user.role === "ADMIN") return true;
  if (user.role === "DINAS" && user.agencyId !== null) {
    return (
      inquiry.assignedAgencyId === user.agencyId ||
      inquiry.opportunitySectorAgencyId === user.agencyId
    );
  }
  return false;
}
