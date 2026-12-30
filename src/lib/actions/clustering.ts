"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { requireRole } from "@/lib/auth/session";
import { writeAudit } from "@/lib/audit";
import { compareK, evaluateK } from "@/lib/clustering/evaluation";
import { groupKey } from "@/lib/clustering/groups";
import { FEATURES, prepareFeatures } from "@/lib/clustering/features";
import { prisma } from "@/lib/prisma";
import { buangSimpanan } from "@/lib/simpanan";

async function dataset(db: Prisma.TransactionClient) {
  const rows = await db.opportunity.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { id: "asc" },
    select: {
      id: true, investmentValue: true, estRoiPercent: true,
      paybackYears: true, jobsEstimate: true, landAreaHa: true,
    },
  });
  return prepareFeatures(rows.map(row => ({
    ...row,
    estRoiPercent: Number(row.estRoiPercent),
    paybackYears: Number(row.paybackYears),
    landAreaHa: row.landAreaHa === null ? null : Number(row.landAreaHa),
  })));
}

export async function previewClusters() {
  await requireRole(["ADMIN"]);
  return compareK((await dataset(prisma)).points);
}

export async function runClustering(k: number) {
  const admin = await requireRole(["ADMIN"]);
  if (!Number.isInteger(k) || k < 2 || k > 6) throw new Error("K tidak valid.");

  const summary = await prisma.$transaction(async tx => {
    const { ids, points, normalization } = await dataset(tx);
    const { labels, centroids, counts, inertia, silhouette } = evaluateK(points, k);
    const groups = counts.map((): number[] => []);
    ids.forEach((id, i) => groups[labels[i]].push(id));
    const old = await tx.cluster.findMany({
      where: { run: { isActive: true } },
      select: { labelId: true, labelEn: true, opportunities: { select: { id: true } } },
    });
    const names = new Map(old.map(({ opportunities, ...labels }) =>
      [groupKey(opportunities.map(o => o.id)), labels] as const));
    await tx.clusterRun.updateMany({
      where: { isActive: true }, data: { isActive: false },
    });
    const run = await tx.clusterRun.create({
      data: {
        k, features: [...FEATURES], normalization, inertia, silhouette,
        createdById: admin.id, isActive: true,
        clusters: { create: centroids.map((centroid, i) => ({
          index: i + 1, centroid,
          labelId: "Kelompok " + (i + 1), labelEn: "Group " + (i + 1),
          ...names.get(groupKey(groups[i])),
        })) },
      },
      include: { clusters: true },
    });

    // Lepaskan tautan lama agar draft yang diterbitkan kembali tidak memakai run lama.
    await tx.opportunity.updateMany({
      where: { status: { not: "PUBLISHED" }, clusterId: { not: null } },
      data: { clusterId: null },
    });
    for (const cluster of run.clusters) {
      const members = groups[cluster.index - 1];
      const updated = await tx.opportunity.updateMany({
        where: { id: { in: members }, status: "PUBLISHED" },
        data: { clusterId: cluster.id },
      });
      if (updated.count !== members.length) throw new Error("Data peluang berubah.");
    }
    return { runId: run.id, k, counts, inertia, silhouette };
  }, { isolationLevel: "Serializable" });
  buangSimpanan();

  await writeAudit({
    actorId: admin.id, action: "cluster.run", entityType: "ClusterRun",
    entityId: summary.runId, metadata: summary,
  });
  revalidatePath("/[locale]/dashboard/ai", "page");
  revalidatePath("/[locale]/peluang", "page");
  return summary;
}

export async function renameCluster(id: number, names: FormData) {
  const admin = await requireRole(["ADMIN"]);
  const labels = ["labelId", "labelEn"].map(key => names.get(key));
  const [labelId, labelEn] = labels.map(v => typeof v === "string" ? v.trim() : "");
  if (!Number.isSafeInteger(id) || !labelId || !labelEn ||
      labelId.length > 80 || labelEn.length > 80) return false;

  const { count } = await prisma.cluster.updateMany({
    where: { id, run: { isActive: true } }, data: { labelId, labelEn },
  });
  if (!count) return false;
  buangSimpanan();
  await writeAudit({ actorId: admin.id, action: "cluster.rename", entityType: "Cluster", entityId: id });
  revalidatePath("/[locale]/dashboard/ai", "page");
  revalidatePath("/[locale]/peluang", "page");
  return true;
}
