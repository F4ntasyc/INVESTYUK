"use server";

import { Prisma, type InquiryEventType, type InquiryStatus } from "@/generated/prisma/client";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { writeAudit } from "@/lib/audit";
import { getCurrentUser } from "@/lib/auth/session";
import { verifyCaptcha } from "@/lib/captcha";
import { getClientIp } from "@/lib/client-ip";
import { toCard } from "@/lib/data/opportunities";
import { cardInclude } from "@/lib/data/publik";
import { pecahRupiah, type RupiahPendek } from "@/lib/format";
import { sendInquiryUpdateEmail } from "@/lib/inquiry-mail";
import { prisma } from "@/lib/prisma";
import { rateLimit, rateLimitAlamat } from "@/lib/rate-limit";
import { generateTrackingCode, normalizeTrackingCode } from "@/lib/tracking-code";
import {
  CONSENT_VERSION,
  deletionRequestSchema,
  inquirySubmitSchema,
  isSpamTiming,
  suggestAgencyId,
  trackLookupSchema,
} from "@/lib/validation/inquiry";

export type InquiryFieldKey =
  | "name"
  | "email"
  | "phone"
  | "organization"
  | "message"
  | "consent";

export type InquiryFormState =
  | { status: "idle" }
  | {
      status: "error";
      code: "validation" | "rateLimited" | "captcha" | "spam" | "generic";
      fieldErrors?: Partial<Record<InquiryFieldKey, boolean>>;
      retryAfterSec?: number;
      values?: {
        name: string;
        email: string;
        phone: string;
        organization: string;
        message: string;
        opportunitySlug: string;
      };
    }
  | {
      status: "ok";
      trackingCode: string;
      email: string;
      mailSent: boolean;
    };

export async function submitInquiryAction(
  _prev: InquiryFormState,
  formData: FormData,
): Promise<InquiryFormState> {
  const rawLocale = formData.get("locale");
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;

  const rawValues = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    organization: String(formData.get("organization") ?? ""),
    message: String(formData.get("message") ?? ""),
    opportunitySlug: String(formData.get("opportunitySlug") ?? ""),
  };

  const parsed = inquirySubmitSchema.safeParse({
    ...rawValues,
    consent: formData.get("consent") === "on" || formData.get("consent") === "true",
    website: String(formData.get("website") ?? ""),
    renderedAt: formData.get("renderedAt"),
    captchaToken: String(formData.get("cf-turnstile-response") ?? ""),
  });

  if (!parsed.success) {
    const fieldErrors: Partial<Record<InquiryFieldKey, boolean>> = {};
    for (const issue of parsed.error.issues) {
      const k = issue.path[0];
      if (
        k === "name" ||
        k === "email" ||
        k === "phone" ||
        k === "organization" ||
        k === "message" ||
        k === "consent"
      ) {
        fieldErrors[k] = true;
      }
    }
    return { status: "error", code: "validation", fieldErrors, values: rawValues };
  }

  const data = parsed.data;
  if (data.website && data.website.length > 0) {
    return { status: "error", code: "spam", values: rawValues };
  }
  if (isSpamTiming(data.renderedAt)) {
    return { status: "error", code: "spam", values: rawValues };
  }

  const ip = await getClientIp();
  const rlIp = rateLimitAlamat("inquiry:ip", ip, 5, 60 * 60 * 1000);
  if (!rlIp.ok) {
    return { status: "error", code: "rateLimited", retryAfterSec: rlIp.retryAfterSec, values: rawValues };
  }
  const rlEmail = rateLimit(`inquiry:email:${data.email}`, 5, 60 * 60 * 1000);
  if (!rlEmail.ok) {
    return { status: "error", code: "rateLimited", retryAfterSec: rlEmail.retryAfterSec, values: rawValues };
  }

  const captcha = await verifyCaptcha(data.captchaToken, ip);
  if (!captcha.ok) {
    return { status: "error", code: "captcha", values: rawValues };
  }

  try {
    const opportunity =
      data.opportunitySlug && data.opportunitySlug !== "none"
        ? await prisma.opportunity.findFirst({
            where: { slug: data.opportunitySlug, status: "PUBLISHED" },
            select: { id: true, sector: { select: { agencyId: true } } },
          })
        : null;

    const currentUser = await getCurrentUser();
    const assignedAgencyId = suggestAgencyId(opportunity);
    const consentAt = new Date();

    let created: { id: number; trackingCode: string } | null = null;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const candidateCode = generateTrackingCode();
      try {
        created = await prisma.$transaction(async (tx) => {
          const inq = await tx.inquiry.create({
            data: {
              trackingCode: candidateCode,
              name: data.name,
              email: data.email,
              phone: data.phone || null,
              organization: data.organization || null,
              message: data.message,
              opportunityId: opportunity?.id ?? null,
              userId: currentUser?.id ?? null,
              assignedAgencyId,
              status: "NEW",
              locale,
              consentAt,
              consentVersion: CONSENT_VERSION,
            },
            select: { id: true, trackingCode: true },
          });
          await tx.inquiryEvent.create({
            data: {
              inquiryId: inq.id,
              type: "CREATED",
              toStatus: "NEW",
              isPublic: true,
              actorId: currentUser?.id ?? null,
            },
          });
          return inq;
        });
        break;
      } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
          continue;
        }
        throw err;
      }
    }

    if (!created) {
      return { status: "error", code: "generic", values: rawValues };
    }

    await writeAudit({
      actorId: currentUser?.id ?? null,
      action: "inquiry.create",
      entityType: "inquiry",
      entityId: created.id,
      metadata: {
        trackingCode: created.trackingCode,
        opportunityId: opportunity?.id ?? null,
        assignedAgencyId,
      },
    });

    const mailSent = await sendInquiryUpdateEmail({
      to: data.email,
      name: data.name,
      trackingCode: created.trackingCode,
      locale,
      kind: "created",
      status: "NEW",
    });

    return {
      status: "ok",
      trackingCode: created.trackingCode,
      email: data.email,
      mailSent,
    };
  } catch (error) {
    console.error("[submitInquiry]", error);
    return { status: "error", code: "generic", values: rawValues };
  }
}

export type TrackEventView = {
  id: number;
  type: InquiryEventType;
  fromStatus: InquiryStatus | null;
  toStatus: InquiryStatus | null;
  message: string | null;
  createdAt: string;
};

export type TrackLookupState =
  | { status: "idle" }
  | { status: "invalid" }
  | { status: "rateLimited"; retryAfterSec: number }
  | { status: "not_found" }
  | { status: "error" }
  | {
      status: "ok";
      inquiry: {
        trackingCode: string;
        status: InquiryStatus;
        createdAt: string;
        name: string;
        message: string;
        opportunity: {
          slug: string;
          title: string;
          image: string;
          imageAlt: string;
          value: RupiahPendek;
          /** false = tidak lagi dipublikasikan, jadi tidak punya halaman. */
          published: boolean;
        } | null;
        agency: { name: string; email: string | null; phone: string | null } | null;
        events: TrackEventView[];
      };
    };

export async function trackInquiryAction(
  _prev: TrackLookupState,
  formData: FormData,
): Promise<TrackLookupState> {
  const rawLocale = formData.get("locale");
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;

  const ip = await getClientIp();
  const rl = rateLimitAlamat("track:ip", ip, 15, 15 * 60 * 1000);
  if (!rl.ok) {
    return { status: "rateLimited", retryAfterSec: rl.retryAfterSec };
  }

  const parsed = trackLookupSchema.safeParse({
    trackingCode: formData.get("trackingCode"),
    email: formData.get("email"),
  });
  if (!parsed.success) return { status: "invalid" };

  const code = normalizeTrackingCode(parsed.data.trackingCode);
  const email = parsed.data.email;

  try {
    const start = Date.now();
    const row = await prisma.inquiry.findUnique({
      where: { trackingCode: code },
      select: {
        trackingCode: true,
        email: true,
        status: true,
        anonymizedAt: true,
        createdAt: true,
        events: {
          where: { isPublic: true },
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            type: true,
            fromStatus: true,
            toStatus: true,
            message: true,
            createdAt: true,
          },
        },
      },
    });

    // Samakan respons untuk kode tidak ada, dianonimkan, atau email berbeda.
    const matched =
      row &&
      !row.anonymizedAt &&
      row.email.trim().toLowerCase() === email;

    const elapsed = Date.now() - start;
    if (elapsed < 120) {
      await new Promise((r) => setTimeout(r, 120 - elapsed));
    }

    if (!matched || !row) return { status: "not_found" };

    // Isi inquiry baru dibaca setelah kode dan email cocok.
    const detail = await prisma.inquiry.findUnique({
      where: { trackingCode: row.trackingCode },
      select: {
        name: true,
        message: true,
        opportunity: { include: cardInclude },
        assignedAgency: { select: { nameId: true, nameEn: true, email: true, phone: true } },
      },
    });
    if (!detail) return { status: "not_found" };

    const { opportunity, assignedAgency } = detail;
    const kartu = opportunity && toCard(opportunity, locale);
    return {
      status: "ok",
      inquiry: {
        trackingCode: row.trackingCode,
        status: row.status,
        createdAt: row.createdAt.toISOString(),
        name: detail.name,
        message: detail.message,
        opportunity: kartu && {
          slug: kartu.slug,
          title: kartu.title,
          image: kartu.imageSrc,
          imageAlt: kartu.imageAlt,
          value: pecahRupiah(opportunity.investmentValue, locale),
          published: opportunity.status === "PUBLISHED",
        },
        agency: assignedAgency && {
          name: locale === "en" ? assignedAgency.nameEn : assignedAgency.nameId,
          email: assignedAgency.email,
          phone: assignedAgency.phone,
        },
        events: row.events.map((ev) => ({
          id: ev.id,
          type: ev.type,
          fromStatus: ev.fromStatus,
          toStatus: ev.toStatus,
          message: ev.message,
          createdAt: ev.createdAt.toISOString(),
        })),
      },
    };
  } catch (error) {
    console.error("[trackInquiry]", error);
    return { status: "error" };
  }
}

export type DeletionRequestState =
  | { status: "idle" }
  | { status: "invalid" }
  | { status: "rateLimited"; retryAfterSec: number }
  | { status: "error" }
  | { status: "ok" };

export async function submitDeletionRequestAction(
  _prev: DeletionRequestState,
  formData: FormData,
): Promise<DeletionRequestState> {
  const ip = await getClientIp();
  const rl = rateLimitAlamat("deletion:ip", ip, 5, 60 * 60 * 1000);
  if (!rl.ok) {
    return { status: "rateLimited", retryAfterSec: rl.retryAfterSec };
  }

  const parsed = deletionRequestSchema.safeParse({
    email: formData.get("email"),
    trackingCode: formData.get("trackingCode"),
  });
  if (!parsed.success) return { status: "invalid" };

  try {
    const code = parsed.data.trackingCode
      ? normalizeTrackingCode(parsed.data.trackingCode)
      : null;
    const req = await prisma.deletionRequest.create({
      data: {
        email: parsed.data.email,
        trackingCode: code || null,
        status: "PENDING",
      },
      select: { id: true },
    });
    await writeAudit({
      action: "deletion_request.create",
      entityType: "deletion_request",
      entityId: req.id,
    });
    return { status: "ok" };
  } catch (error) {
    console.error("[deletionRequest]", error);
    return { status: "error" };
  }
}
