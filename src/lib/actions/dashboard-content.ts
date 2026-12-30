"use server";

import type { PublishStatus } from "@/generated/prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writeAudit } from "@/lib/audit";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { buangSimpanan } from "@/lib/simpanan";

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return null;
  return user;
}

export async function saveProcedureAction(formData: FormData) {
  const admin = await requireAdmin();
  if (!admin) return { ok: false as const };
  const schema = z.object({
    id: z.coerce.number().int().positive().optional(),
    stepOrder: z.coerce.number().int().min(1),
    titleId: z.string().trim().min(2).max(200),
    titleEn: z.string().trim().min(2).max(200),
    contentId: z.string().trim().min(2).max(2000),
    contentEn: z.string().trim().min(2).max(2000),
  });
  const parsed = schema.safeParse({
    id: formData.get("id") || undefined,
    stepOrder: formData.get("stepOrder"),
    titleId: formData.get("titleId"),
    titleEn: formData.get("titleEn"),
    contentId: formData.get("contentId"),
    contentEn: formData.get("contentEn"),
  });
  if (!parsed.success) return { ok: false as const };
  const { id, ...data } = parsed.data;
  if (id) {
    await prisma.procedureStep.update({ where: { id }, data });
    buangSimpanan();
  } else {
    await prisma.procedureStep.create({ data });
    buangSimpanan();
  }
  await writeAudit({ actorId: admin.id, action: "content.procedure_save", entityType: "procedure_step", entityId: id });
  revalidatePath("/dashboard/konten");
  revalidatePath("/en/dashboard/konten");
  revalidatePath("/prosedur");
  revalidatePath("/en/prosedur");
  return { ok: true as const };
}

export async function deleteProcedureAction(id: number) {
  const admin = await requireAdmin();
  if (!admin) return;
  await prisma.procedureStep.delete({ where: { id } });
  buangSimpanan();
  await writeAudit({ actorId: admin.id, action: "content.procedure_delete", entityType: "procedure_step", entityId: id });
  revalidatePath("/dashboard/konten");
  revalidatePath("/en/dashboard/konten");
  revalidatePath("/prosedur");
  revalidatePath("/en/prosedur");
}

export async function saveFaqAction(formData: FormData) {
  const admin = await requireAdmin();
  if (!admin) return { ok: false as const };
  const schema = z.object({
    id: z.coerce.number().int().positive().optional(),
    questionId: z.string().trim().min(3).max(400),
    questionEn: z.string().trim().min(3).max(400),
    answerId: z.string().trim().min(3).max(3000),
    answerEn: z.string().trim().min(3).max(3000),
    sortOrder: z.coerce.number().int().default(0),
  });
  const parsed = schema.safeParse({
    id: formData.get("id") || undefined,
    questionId: formData.get("questionId"),
    questionEn: formData.get("questionEn"),
    answerId: formData.get("answerId"),
    answerEn: formData.get("answerEn"),
    sortOrder: formData.get("sortOrder") || 0,
  });
  if (!parsed.success) return { ok: false as const };
  const { id, ...data } = parsed.data;
  if (id) {
    await prisma.faq.update({ where: { id }, data });
    buangSimpanan();
  } else {
    await prisma.faq.create({ data });
    buangSimpanan();
  }
  await writeAudit({ actorId: admin.id, action: "content.faq_save", entityType: "faq", entityId: id });
  revalidatePath("/dashboard/konten");
  revalidatePath("/en/dashboard/konten");
  revalidatePath("/faq");
  revalidatePath("/en/faq");
  return { ok: true as const };
}

export async function deleteFaqAction(id: number) {
  const admin = await requireAdmin();
  if (!admin) return;
  await prisma.faq.delete({ where: { id } });
  buangSimpanan();
  await writeAudit({ actorId: admin.id, action: "content.faq_delete", entityType: "faq", entityId: id });
  revalidatePath("/dashboard/konten");
  revalidatePath("/en/dashboard/konten");
  revalidatePath("/faq");
  revalidatePath("/en/faq");
}

export async function saveArticleAction(formData: FormData) {
  const admin = await requireAdmin();
  if (!admin) return { ok: false as const };
  const schema = z.object({
    id: z.coerce.number().int().positive().optional(),
    slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(120),
    titleId: z.string().trim().min(3).max(200),
    titleEn: z.string().trim().min(3).max(200),
    excerptId: z.string().trim().max(500).optional(),
    excerptEn: z.string().trim().max(500).optional(),
    contentId: z.string().trim().min(10).max(30000),
    contentEn: z.string().trim().min(10).max(30000),
    category: z.string().trim().max(40).optional(),
    status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  });
  const parsed = schema.safeParse({
    id: formData.get("id") || undefined,
    slug: formData.get("slug"),
    titleId: formData.get("titleId"),
    titleEn: formData.get("titleEn"),
    excerptId: formData.get("excerptId") || "",
    excerptEn: formData.get("excerptEn") || "",
    contentId: formData.get("contentId"),
    contentEn: formData.get("contentEn"),
    category: formData.get("category") || "dasar",
    status: formData.get("status") || "DRAFT",
  });
  if (!parsed.success) return { ok: false as const };
  const { id, ...d } = parsed.data;
  try {
    if (id) {
      const existing = await prisma.article.findUnique({ where: { id }, select: { publishedAt: true } });
      await prisma.article.update({
        where: { id },
        data: {
          ...d,
          status: d.status as PublishStatus,
          publishedAt:
            d.status === "PUBLISHED" && !existing?.publishedAt
              ? new Date()
              : existing?.publishedAt ?? null,
        },
      });
      buangSimpanan();
    } else {
      await prisma.article.create({
        data: {
          ...d,
          status: d.status as PublishStatus,
          authorId: admin.id,
          publishedAt: d.status === "PUBLISHED" ? new Date() : null,
        },
      });
      buangSimpanan();
    }
    await writeAudit({ actorId: admin.id, action: "content.article_save", entityType: "article", entityId: id });
    revalidatePath("/dashboard/konten");
    revalidatePath("/en/dashboard/konten");
    revalidatePath("/edukasi");
    revalidatePath("/en/edukasi");
    revalidatePath(`/edukasi/${d.slug}`);
    revalidatePath(`/en/edukasi/${d.slug}`);
    return { ok: true as const };
  } catch {
    return { ok: false as const };
  }
}

export async function deleteArticleAction(id: number) {
  const admin = await requireAdmin();
  if (!admin) return;
  await prisma.article.delete({ where: { id } });
  buangSimpanan();
  await writeAudit({ actorId: admin.id, action: "content.article_delete", entityType: "article", entityId: id });
  revalidatePath("/dashboard/konten");
  revalidatePath("/en/dashboard/konten");
  revalidatePath("/edukasi");
  revalidatePath("/en/edukasi");
}
