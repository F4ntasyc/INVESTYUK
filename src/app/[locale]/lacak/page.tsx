import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TrackForm } from "@/components/inquiry/track-form";
import { container } from "@/components/site/container";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/lacak">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "track" });
  return { title: t("title") };
}

export default async function LacakPage({
  params,
  searchParams,
}: PageProps<"/[locale]/lacak">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const sp = await searchParams;
  const initialCode = typeof sp.kode === "string" ? sp.kode.slice(0, 40) : "";
  const t = await getTranslations("track");

  return (
    <div className={`${container} py-12 lg:py-16`}>
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              {t("title")}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-text-2">{t("intro")}</p>
          </div>
          <Button asChild variant="outline">
            <Link href="/inquiry">{t("ctaInquiry")}</Link>
          </Button>
        </div>

        <TrackForm initialCode={initialCode} />
      </div>
    </div>
  );
}
