import { ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { InquiryForm } from "@/components/inquiry/inquiry-form";
import { container } from "@/components/site/container";
import { routing } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/inquiry">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "inquiry" });
  return { title: t("title") };
}

export default async function InquiryPage({
  params,
  searchParams,
}: PageProps<"/[locale]/inquiry">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const sp = await searchParams;
  const initialSlug = typeof sp.peluang === "string" ? sp.peluang : undefined;
  const t = await getTranslations("inquiry");
  const en = locale === "en";

  const [opportunities, user] = await Promise.all([
    prisma.opportunity.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ featured: "desc" }, { titleId: "asc" }],
      select: {
        slug: true,
        titleId: true,
        titleEn: true,
        sector: {
          select: {
            nameId: true,
            nameEn: true,
            agency: { select: { nameId: true, nameEn: true } },
          },
        },
      },
    }),
    getCurrentUser(),
  ]);

  const options = opportunities.map((o) => ({
    slug: o.slug,
    title: en ? o.titleEn : o.titleId,
    sectorName: en ? o.sector.nameEn : o.sector.nameId,
    agencyName: en ? o.sector.agency.nameEn : o.sector.agency.nameId,
  }));

  return (
    <div className={`${container} py-12 lg:py-16`}>
      <div className="mx-auto max-w-3xl">
        <div className="mb-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-tint-blue px-3 py-1 text-xs font-semibold text-icon-blue">
            <ShieldCheck aria-hidden className="size-3.5" />
            {t("consentLink")}
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-text-2">{t("intro")}</p>
        </div>

        <InquiryForm
          opportunities={options}
          initialSlug={initialSlug}
          defaultName={user?.name ?? ""}
          defaultEmail={user?.email ?? ""}
          turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
        />
      </div>
    </div>
  );
}
