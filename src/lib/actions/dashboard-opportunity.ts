"use server";

import { Prisma, type PublishStatus } from "@/generated/prisma/client";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { hasLocale } from "next-intl";
import { z } from "zod";
import { redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { writeAudit } from "@/lib/audit";
import { semanticNyala } from "@/lib/ai/embedding";
import { syncOpportunityEmbedding } from "@/lib/ai/opportunity-embeddings";
import { getCurrentUser, STAFF_ROLES } from "@/lib/auth/session";
import { canManageOpportunity } from "@/lib/data/dashboard-scope";
import { prisma } from "@/lib/prisma";
import { buangSimpanan } from "@/lib/simpanan";
import { deleteUploadedImageByUrl, saveUploadedImage } from "@/lib/uploads";

const oppSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(120),
  titleId: z.string().trim().min(3).max(200),
  titleEn: z.string().trim().min(3).max(200),
  summaryId: z.string().trim().min(10).max(1000),
  summaryEn: z.string().trim().min(10).max(1000),
  descriptionId: z.string().trim().min(10).max(20000),
  descriptionEn: z.string().trim().min(10).max(20000),
  sectorId: z.coerce.number().int().positive(),
  districtId: z.coerce.number().int().positive(),
  address: z.string().trim().max(250).optional().or(z.literal("")),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  investmentValue: z.string().trim().regex(/^\d+$/),
  estRoiPercent: z.coerce.number().min(0).max(999),
  paybackYears: z.coerce.number().min(0.1).max(100),
  landAreaHa: z.string().trim().optional().or(z.literal("")),
  jobsEstimate: z.string().trim().optional().or(z.literal("")),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  featured: z.boolean(),
});

export type OppFormState = {
  status: "idle" | "ok" | "error" | "forbidden" | "duplicateSlug";
  message?: string;
};

async function requireStaff() {
  const user = await getCurrentUser();
  if (!user || !STAFF_ROLES.includes(user.role)) return null;
  return user;
}

/** Sesudah respons terkirim, supaya tombol simpan tidak menunggu model. */
function refreshEmbedding(id: number) {
  if (!semanticNyala()) return;
  after(async () => {
    try {
      if (await syncOpportunityEmbedding(prisma, id)) buangSimpanan();
    } catch (error) {
      console.warn("[embedding] Pembaruan peluang gagal:", error);
    }
  });
}

export async function saveOpportunityAction(
  _prev: OppFormState,
  formData: FormData,
): Promise<OppFormState> {
  const user = await requireStaff();
  if (!user) return { status: "forbidden" };

  const rawLocale = formData.get("locale");
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;

  const parsed = oppSchema.safeParse({
    id: formData.get("id") || undefined,
    slug: formData.get("slug"),
    titleId: formData.get("titleId"),
    titleEn: formData.get("titleEn"),
    summaryId: formData.get("summaryId"),
    summaryEn: formData.get("summaryEn"),
    descriptionId: formData.get("descriptionId"),
    descriptionEn: formData.get("descriptionEn"),
    sectorId: formData.get("sectorId"),
    districtId: formData.get("districtId"),
    address: formData.get("address"),
    latitude: formData.get("latitude"),
    longitude: formData.get("longitude"),
    investmentValue: formData.get("investmentValue"),
    estRoiPercent: formData.get("estRoiPercent"),
    paybackYears: formData.get("paybackYears"),
    landAreaHa: formData.get("landAreaHa"),
    jobsEstimate: formData.get("jobsEstimate"),
    status: formData.get("status"),
    featured: formData.get("featured") === "on",
  });

  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.path.join(".") };
  }

  const data = parsed.data;
  const targetSector = await prisma.sector.findUnique({
    where: { id: data.sectorId },
    select: { id: true, agencyId: true },
  });
  if (!targetSector || !canManageOpportunity(user, targetSector.agencyId)) {
    return { status: "forbidden" };
  }

  const landArea =
    data.landAreaHa && Number.isFinite(Number(data.landAreaHa))
      ? Number(data.landAreaHa)
      : null;
  const jobs =
    data.jobsEstimate && Number.isInteger(Number(data.jobsEstimate))
      ? Number(data.jobsEstimate)
      : null;

  try {
    if (!data.id) {
      const created = await prisma.opportunity.create({
        data: {
          slug: data.slug,
          titleId: data.titleId,
          titleEn: data.titleEn,
          summaryId: data.summaryId,
          summaryEn: data.summaryEn,
          descriptionId: data.descriptionId,
          descriptionEn: data.descriptionEn,
          sectorId: data.sectorId,
          districtId: data.districtId,
          address: data.address || null,
          latitude: data.latitude,
          longitude: data.longitude,
          investmentValue: BigInt(data.investmentValue),
          estRoiPercent: data.estRoiPercent,
          paybackYears: data.paybackYears,
          landAreaHa: landArea,
          jobsEstimate: jobs,
          status: data.status as PublishStatus,
          featured: data.featured,
          publishedAt: data.status === "PUBLISHED" ? new Date() : null,
        },
        select: { id: true },
      });
      buangSimpanan();
      refreshEmbedding(created.id);
      await writeAudit({
        actorId: user.id,
        action: "opportunity.create",
        entityType: "opportunity",
        entityId: created.id,
        metadata: { slug: data.slug, status: data.status },
      });
      revalidatePath("/dashboard/peluang");
      redirect({
        href: { pathname: `/dashboard/peluang/${created.id}`, query: { flash: "created" } },
        locale,
      });
      return { status: "ok" };
    }

    const existing = await prisma.opportunity.findUnique({
      where: { id: data.id },
      include: { sector: { select: { agencyId: true } } },
    });
    if (!existing) return { status: "error" };
    if (!canManageOpportunity(user, existing.sector.agencyId)) {
      return { status: "forbidden" };
    }

    const textChanged =
      existing.titleId !== data.titleId ||
      existing.titleEn !== data.titleEn ||
      existing.summaryId !== data.summaryId ||
      existing.summaryEn !== data.summaryEn ||
      existing.descriptionId !== data.descriptionId ||
      existing.descriptionEn !== data.descriptionEn;

    await prisma.opportunity.update({
      where: { id: data.id },
      data: {
        slug: data.slug,
        titleId: data.titleId,
        titleEn: data.titleEn,
        summaryId: data.summaryId,
        summaryEn: data.summaryEn,
        descriptionId: data.descriptionId,
        descriptionEn: data.descriptionEn,
        sectorId: data.sectorId,
        districtId: data.districtId,
        address: data.address || null,
        latitude: data.latitude,
        longitude: data.longitude,
        investmentValue: BigInt(data.investmentValue),
        estRoiPercent: data.estRoiPercent,
        paybackYears: data.paybackYears,
        landAreaHa: landArea,
        jobsEstimate: jobs,
        status: data.status as PublishStatus,
        featured: data.featured,
        publishedAt:
          data.status === "PUBLISHED" && !existing.publishedAt
            ? new Date()
            : existing.publishedAt,
        // Tandai embedding perlu dihitung ulang (refreshEmbedding di bawah); JANGAN sentuh clusterId.
        ...(textChanged ? { embeddingHash: null } : {}),
      },
    });
    buangSimpanan();

    refreshEmbedding(data.id);

    await writeAudit({
      actorId: user.id,
      action: existing.status !== data.status ? "opportunity.status_change" : "opportunity.update",
      entityType: "opportunity",
      entityId: data.id,
      metadata: {
        fromStatus: existing.status,
        toStatus: data.status,
        textChanged,
      },
    });

    revalidatePath("/dashboard/peluang");
    revalidatePath(`/dashboard/peluang/${data.id}`);
    revalidatePath("/peluang");
    revalidatePath(`/peluang/${data.slug}`);
    return { status: "ok" };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { status: "duplicateSlug" };
    }
    if ((error as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) {
      throw error;
    }
    console.error("[saveOpportunity]", error);
    return { status: "error" };
  }
}

export async function deleteOrArchiveOpportunityAction(
  opportunityId: number,
  locale: "id" | "en",
) {
  const user = await requireStaff();
  if (!user) return;

  const existing = await prisma.opportunity.findUnique({
    where: { id: opportunityId },
    include: {
      sector: { select: { agencyId: true } },
      _count: { select: { inquiries: true } },
    },
  });
  if (!existing || !canManageOpportunity(user, existing.sector.agencyId)) return;

  if (existing._count.inquiries > 0) {
    await prisma.opportunity.update({
      where: { id: opportunityId },
      data: { status: "ARCHIVED" },
    });
    buangSimpanan();
    await writeAudit({
      actorId: user.id,
      action: "opportunity.archive",
      entityType: "opportunity",
      entityId: opportunityId,
    });
    revalidatePath("/dashboard/peluang");
    redirect({ href: { pathname: "/dashboard/peluang", query: { flash: "archived" } }, locale });
  } else {
    await prisma.opportunity.delete({ where: { id: opportunityId } });
    buangSimpanan();
    await writeAudit({
      actorId: user.id,
      action: "opportunity.delete",
      entityType: "opportunity",
      entityId: opportunityId,
    });
    revalidatePath("/dashboard/peluang");
    redirect({ href: { pathname: "/dashboard/peluang", query: { flash: "deleted" } }, locale });
  }
}

export async function uploadOpportunityImageAction(formData: FormData) {
  const user = await requireStaff();
  if (!user) return { ok: false as const, error: "forbidden" };

  const oppId = Number(formData.get("opportunityId"));
  const file = formData.get("file");
  const altId = String(formData.get("altId") ?? "").trim().slice(0, 200);
  const altEn = String(formData.get("altEn") ?? "").trim().slice(0, 200);

  if (!Number.isInteger(oppId) || !(file instanceof File)) {
    return { ok: false as const, error: "invalid" };
  }

  const opp = await prisma.opportunity.findUnique({
    where: { id: oppId },
    include: { sector: { select: { agencyId: true } }, images: true },
  });
  if (!opp || !canManageOpportunity(user, opp.sector.agencyId)) {
    return { ok: false as const, error: "forbidden" };
  }

  const saved = await saveUploadedImage(file, "opportunities");
  if (!saved.ok) return { ok: false as const, error: saved.error };

  await prisma.$transaction([
    prisma.opportunityImage.create({
      data: {
        opportunityId: oppId,
        url: saved.url,
        altId: altId || opp.titleId,
        altEn: altEn || opp.titleEn,
        sortOrder: opp.images.length,
      },
    }),
    ...(opp.images.length === 0 || !opp.coverImageUrl
      ? [prisma.opportunity.update({ where: { id: oppId }, data: { coverImageUrl: saved.url } })]
      : []),
  ]);
  buangSimpanan();

  await writeAudit({
    actorId: user.id,
    action: "opportunity.image_upload",
    entityType: "opportunity",
    entityId: oppId,
  });

  revalidatePath(`/dashboard/peluang/${oppId}`);
  return { ok: true as const };
}

export async function deleteOpportunityImageAction(imageId: number) {
  const user = await requireStaff();
  if (!user) return;

  const img = await prisma.opportunityImage.findUnique({
    where: { id: imageId },
    include: { opportunity: { include: { sector: { select: { agencyId: true } } } } },
  });
  if (!img || !canManageOpportunity(user, img.opportunity.sector.agencyId)) return;

  await prisma.opportunityImage.delete({ where: { id: imageId } });
  buangSimpanan();
  await deleteUploadedImageByUrl(img.url);

  if (img.opportunity.coverImageUrl === img.url) {
    const next = await prisma.opportunityImage.findFirst({
      where: { opportunityId: img.opportunityId },
      orderBy: { sortOrder: "asc" },
    });
    await prisma.opportunity.update({
      where: { id: img.opportunityId },
      data: { coverImageUrl: next?.url ?? null },
    });
    buangSimpanan();
  }
  revalidatePath(`/dashboard/peluang/${img.opportunityId}`);
  revalidatePath(`/en/dashboard/peluang/${img.opportunityId}`);
}

export async function setOpportunityCoverAction(imageId: number) {
  const user = await requireStaff();
  if (!user) return;

  const img = await prisma.opportunityImage.findUnique({
    where: { id: imageId },
    include: {
      opportunity: {
        select: { id: true, slug: true, sector: { select: { agencyId: true } } },
      },
    },
  });
  if (!img || !canManageOpportunity(user, img.opportunity.sector.agencyId)) return;

  await prisma.opportunity.update({
    where: { id: img.opportunity.id },
    data: { coverImageUrl: img.url },
  });
  buangSimpanan();
  await writeAudit({
    actorId: user.id,
    action: "opportunity.cover_change",
    entityType: "opportunity",
    entityId: img.opportunity.id,
    metadata: { imageId: img.id },
  });

  revalidatePath(`/dashboard/peluang/${img.opportunity.id}`);
  revalidatePath(`/en/dashboard/peluang/${img.opportunity.id}`);
  revalidatePath("/peluang");
  revalidatePath("/en/peluang");
  revalidatePath(`/peluang/${img.opportunity.slug}`);
  revalidatePath(`/en/peluang/${img.opportunity.slug}`);
}

export async function addRequirementAction(formData: FormData) {
  const user = await requireStaff();
  if (!user) return;

  const oppId = Number(formData.get("opportunityId"));
  const textId = String(formData.get("textId") ?? "").trim().slice(0, 500);
  const textEn = String(formData.get("textEn") ?? "").trim().slice(0, 500);
  if (!Number.isInteger(oppId) || !textId || !textEn) return;

  const opp = await prisma.opportunity.findUnique({
    where: { id: oppId },
    include: { sector: { select: { agencyId: true } }, _count: { select: { requirements: true } } },
  });
  if (!opp || !canManageOpportunity(user, opp.sector.agencyId)) return;

  await prisma.opportunityRequirement.create({
    data: {
      opportunityId: oppId,
      textId,
      textEn,
      sortOrder: opp._count.requirements,
    },
  });
  revalidatePath(`/dashboard/peluang/${oppId}`);
}

export async function deleteRequirementAction(reqId: number) {
  const user = await requireStaff();
  if (!user) return;

  const req = await prisma.opportunityRequirement.findUnique({
    where: { id: reqId },
    include: { opportunity: { include: { sector: { select: { agencyId: true } } } } },
  });
  if (!req || !canManageOpportunity(user, req.opportunity.sector.agencyId)) return;

  await prisma.opportunityRequirement.delete({ where: { id: reqId } });
  revalidatePath(`/dashboard/peluang/${req.opportunityId}`);
}
