import { z } from "zod";

export const CONSENT_VERSION = "2026-1";

export const inquirySubmitSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(190),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  organization: z.string().trim().max(150).optional().or(z.literal("")),
  message: z.string().trim().min(10).max(2000),
  opportunitySlug: z.string().trim().max(120).optional().or(z.literal("")),
  consent: z.literal(true),
  // Anti-spam: honeypot (harus kosong) & timestamp render formulir
  website: z.string().max(200).optional().or(z.literal("")),
  renderedAt: z.coerce.number().finite().positive(),
  captchaToken: z.string().max(4096).optional().or(z.literal("")),
});

export const trackLookupSchema = z.object({
  trackingCode: z.string().trim().min(6).max(40),
  email: z.string().trim().toLowerCase().email().max(190),
});

export const deletionRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(190),
  trackingCode: z.string().trim().max(40).optional().or(z.literal("")),
});

const MIN_SUBMIT_MS = 2000;
const MAX_FORM_AGE_MS = 24 * 60 * 60 * 1000;

/**
 * Validasi time-trap sederhana: bot biasanya mengirim form < 2 detik setelah render.
 */
export function isSpamTiming(renderedAtMs: number, nowMs = Date.now()): boolean {
  if (!Number.isFinite(renderedAtMs) || renderedAtMs <= 0) return true;
  const elapsed = nowMs - renderedAtMs;
  return elapsed < MIN_SUBMIT_MS || elapsed > MAX_FORM_AGE_MS;
}

/** Tentukan saran agensi penanggung jawab dari sektor peluang (FR-INQ-05). */
export function suggestAgencyId(
  opportunity: { sector?: { agencyId: number } | null } | null | undefined,
): number | null {
  return opportunity?.sector?.agencyId ?? null;
}
