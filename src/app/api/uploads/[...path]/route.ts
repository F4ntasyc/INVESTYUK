import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getUploadRoot } from "@/lib/uploads";

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

const SAFE_SEGMENT = /^[a-zA-Z0-9._-]+$/;

export async function GET(
  _req: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path: segments } = await context.params;
  if (!segments || segments.length === 0 || segments.some((s) => !SAFE_SEGMENT.test(s) || s === "..")) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const root = getUploadRoot();
  const target = path.resolve(root, ...segments);
  if (!target.startsWith(root + path.sep)) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const ext = path.extname(target).toLowerCase();
  const contentType = MIME[ext];
  if (!contentType) {
    return new NextResponse("Not Found", { status: 404 });
  }

  try {
    const data = await readFile(target);
    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new NextResponse("Not Found", { status: 404 });
  }
}
