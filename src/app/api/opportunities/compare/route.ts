import { NextRequest, NextResponse } from "next/server";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { getOpportunitiesByIds } from "@/lib/data/opportunities";

export async function GET(request: NextRequest) {
  const rawIds = request.nextUrl.searchParams.get("ids") ?? "";
  const rawLocale = request.nextUrl.searchParams.get("locale");
  const locale = hasLocale(routing.locales, rawLocale)
    ? rawLocale
    : routing.defaultLocale;

  const ids = rawIds
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, 3);

  if (ids.length === 0) {
    return NextResponse.json({ items: [] });
  }

  const items = await getOpportunitiesByIds(locale, ids);
  return NextResponse.json({ items });
}
