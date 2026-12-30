"use server";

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

const slugSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80);

export async function saveAgencyAction(formData: FormData) {
  const admin = await requireAdmin();
  if (!admin) return { ok: false as const };
  const schema = z.object({
    id: z.coerce.number().int().positive().optional(),
    nameId: z.string().trim().min(2).max(160),
    nameEn: z.string().trim().min(2).max(160),
    email: z.string().trim().max(190).optional(),
    phone: z.string().trim().max(40).optional(),
  });
  const parsed = schema.safeParse({
    id: formData.get("id") || undefined,
    nameId: formData.get("nameId"),
    nameEn: formData.get("nameEn"),
    email: formData.get("email") || "",
    phone: formData.get("phone") || "",
  });
  if (!parsed.success) return { ok: false as const };
  const d = parsed.data;
  const data = { nameId: d.nameId, nameEn: d.nameEn, email: d.email || null, phone: d.phone || null };
  if (d.id) {
    await prisma.agency.update({ where: { id: d.id }, data });
    buangSimpanan();
  } else {
    await prisma.agency.create({ data });
    buangSimpanan();
  }
  await writeAudit({ actorId: admin.id, action: "master.agency_save", entityType: "agency", entityId: d.id });
  revalidatePath("/dashboard/sektor");
  revalidatePath("/en/dashboard/sektor");
  return { ok: true as const };
}

export async function deleteAgencyAction(id: number) {
  const admin = await requireAdmin();
  if (!admin) return { ok: false as const };
  const counts = await prisma.agency.findUnique({
    where: { id },
    include: { _count: { select: { sectors: true, users: true, inquiries: true } } },
  });
  if (!counts || counts._count.sectors > 0 || counts._count.users > 0 || counts._count.inquiries > 0) {
    return { ok: false as const, error: "inUse" };
  }
  await prisma.agency.delete({ where: { id } });
  buangSimpanan();
  await writeAudit({ actorId: admin.id, action: "master.agency_delete", entityType: "agency", entityId: id });
  revalidatePath("/dashboard/sektor");
  revalidatePath("/en/dashboard/sektor");
  return { ok: true as const };
}

export async function saveSectorAction(formData: FormData) {
  const admin = await requireAdmin();
  if (!admin) return { ok: false as const };
  const schema = z.object({
    id: z.coerce.number().int().positive().optional(),
    slug: slugSchema,
    nameId: z.string().trim().min(2).max(120),
    nameEn: z.string().trim().min(2).max(120),
    descriptionId: z.string().trim().min(2).max(1500),
    descriptionEn: z.string().trim().min(2).max(1500),
    color: z.enum(["green", "purple", "blue", "orange", "pink", "teal", "indigo"]),
    icon: z.string().trim().max(40).optional(),
    sortOrder: z.coerce.number().int().default(0),
    agencyId: z.coerce.number().int().positive(),
  });
  const parsed = schema.safeParse({
    id: formData.get("id") || undefined,
    slug: formData.get("slug"),
    nameId: formData.get("nameId"),
    nameEn: formData.get("nameEn"),
    descriptionId: formData.get("descriptionId"),
    descriptionEn: formData.get("descriptionEn"),
    color: formData.get("color") || "blue",
    icon: formData.get("icon") || "Building2",
    sortOrder: formData.get("sortOrder") || 0,
    agencyId: formData.get("agencyId"),
  });
  if (!parsed.success) return { ok: false as const };
  const { id, ...data } = parsed.data;
  try {
    if (id) {
      await prisma.sector.update({ where: { id }, data });
      buangSimpanan();
    } else {
      await prisma.sector.create({ data });
      buangSimpanan();
    }
    await writeAudit({ actorId: admin.id, action: "master.sector_save", entityType: "sector", entityId: id });
    revalidatePath("/dashboard/sektor");
    revalidatePath("/en/dashboard/sektor");
    revalidatePath("/sektor");
    revalidatePath("/en/sektor");
    revalidatePath("/peluang");
    revalidatePath("/en/peluang");
    return { ok: true as const };
  } catch {
    return { ok: false as const };
  }
}

export async function deleteSectorAction(id: number) {
  const admin = await requireAdmin();
  if (!admin) return { ok: false as const };
  const count = await prisma.opportunity.count({ where: { sectorId: id } });
  if (count > 0) return { ok: false as const, error: "inUse" };
  await prisma.sector.delete({ where: { id } });
  buangSimpanan();
  await writeAudit({ actorId: admin.id, action: "master.sector_delete", entityType: "sector", entityId: id });
  revalidatePath("/dashboard/sektor");
  revalidatePath("/en/dashboard/sektor");
  revalidatePath("/sektor");
  revalidatePath("/en/sektor");
  return { ok: true as const };
}

export async function saveDistrictAction(formData: FormData) {
  const admin = await requireAdmin();
  if (!admin) return { ok: false as const };
  const schema = z.object({
    id: z.coerce.number().int().positive().optional(),
    slug: slugSchema,
    name: z.string().trim().min(2).max(120),
    latitude: z.coerce.number().min(-90).max(90),
    longitude: z.coerce.number().min(-180).max(180),
  });
  const parsed = schema.safeParse({
    id: formData.get("id") || undefined,
    slug: formData.get("slug"),
    name: formData.get("name"),
    latitude: formData.get("latitude"),
    longitude: formData.get("longitude"),
  });
  if (!parsed.success) return { ok: false as const };
  const { id, ...data } = parsed.data;
  try {
    if (id) {
      await prisma.district.update({ where: { id }, data });
      buangSimpanan();
    } else {
      await prisma.district.create({ data });
      buangSimpanan();
    }
    await writeAudit({ actorId: admin.id, action: "master.district_save", entityType: "district", entityId: id });
    revalidatePath("/dashboard/sektor");
    revalidatePath("/en/dashboard/sektor");
    revalidatePath("/peluang");
    revalidatePath("/en/peluang");
    return { ok: true as const };
  } catch {
    return { ok: false as const };
  }
}

export async function deleteDistrictAction(id: number) {
  const admin = await requireAdmin();
  if (!admin) return { ok: false as const };
  const count = await prisma.opportunity.count({ where: { districtId: id } });
  if (count > 0) return { ok: false as const, error: "inUse" };
  await prisma.district.delete({ where: { id } });
  buangSimpanan();
  await writeAudit({ actorId: admin.id, action: "master.district_delete", entityType: "district", entityId: id });
  revalidatePath("/dashboard/sektor");
  revalidatePath("/en/dashboard/sektor");
  revalidatePath("/peluang");
  revalidatePath("/en/peluang");
  return { ok: true as const };
}
