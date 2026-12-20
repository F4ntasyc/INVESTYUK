import type { InquiryStatus, Role } from "@/generated/prisma/client";

const ALLOWED_TRANSITIONS: Record<InquiryStatus, InquiryStatus[]> = {
  NEW: ["IN_PROGRESS", "REPLIED", "DONE"],
  IN_PROGRESS: ["REPLIED", "DONE"],
  REPLIED: ["IN_PROGRESS", "DONE"],
  DONE: [], // Hanya ADMIN yang boleh membuka ulang
};

/** Validasi transisi status inquiry (PRD FR-INQ-04). */
export function isAllowedStatusTransition(
  from: InquiryStatus,
  to: InquiryStatus,
  role: Role,
): boolean {
  if (from === to) return false;
  if (from === "DONE" && role === "ADMIN") return true;
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function buildAnonymizedInquiryEmail(inquiryId: number): string {
  return `anon-${inquiryId}@anonymized.invalid`;
}
