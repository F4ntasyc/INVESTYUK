import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { detectImageExtension } from "@/lib/image-magic";

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

export function getUploadRoot(): string {
  return path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads"));
}

export async function saveUploadedImage(
  file: File,
  folder = "opportunities",
): Promise<{ ok: true; url: string } | { ok: false; error: "size" | "type" }> {
  if (!file || file.size === 0 || file.size > MAX_BYTES) {
    return { ok: false, error: "size" };
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = detectImageExtension(bytes);
  if (!ext) {
    return { ok: false, error: "type" };
  }

  const safeFolder = folder.replace(/[^a-z0-9_-]/gi, "");
  const fileName = `${randomUUID()}.${ext}`;
  const targetDir = path.join(getUploadRoot(), safeFolder);
  await mkdir(targetDir, { recursive: true });
  await writeFile(path.join(targetDir, fileName), bytes);

  return { ok: true, url: `/api/uploads/${safeFolder}/${fileName}` };
}

export async function deleteUploadedImageByUrl(url: string) {
  if (!url.startsWith("/api/uploads/")) return;
  const rel = url.slice("/api/uploads/".length);
  const root = getUploadRoot();
  const full = path.resolve(root, rel);
  if (!full.startsWith(root + path.sep)) return;
  try {
    await unlink(full);
  } catch {
    /* file mungkin sudah terhapus */
  }
}
