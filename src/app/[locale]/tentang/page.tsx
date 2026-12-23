import { Info, ShieldCheck, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { container } from "@/components/site/container";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/tentang">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "content.about" });
  return { title: t("title") };
}

export default async function TentangPage({ params }: PageProps<"/[locale]/tentang">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, tf] = await Promise.all([
    getTranslations("content.about"),
    getTranslations("footer"),
  ]);
  const features = t.raw("features") as { title: string; desc: string }[];

  return (
    <div className={`${container} py-12 lg:py-16`}>
      <div className="mx-auto max-w-4xl space-y-10">
        <header className="space-y-4">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1>
          <p className="text-base leading-relaxed text-text-2">{t("intro")}</p>
          <p className="flex items-start gap-2.5 rounded-xl border border-tint-blue bg-tint-blue-soft px-4 py-3 text-sm text-navy">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-blue" />
            {t("academicNotice")}
          </p>
        </header>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-navy">{t("featuresTitle")}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {features.map((f) => (
              <div key={f.title} className="rounded-card border border-border bg-white p-6 shadow-card">
                <h3 className="text-lg font-bold text-navy">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-text-2">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3 rounded-card border border-border bg-section p-6 sm:p-8">
          <h2 className="flex items-center gap-2 text-xl font-bold text-navy">
            <Sparkles aria-hidden className="size-5 text-blue" />
            {t("aiTitle")}
          </h2>
          <p className="text-base leading-relaxed text-text">{t("aiBody")}</p>
        </section>

        <section className="space-y-3 rounded-card border border-border bg-white p-6 shadow-card sm:p-8">
          <h2 className="flex items-center gap-2 text-xl font-bold text-navy">
            <ShieldCheck aria-hidden className="size-5 text-icon-green" />
            {t("contactTitle")}
          </h2>
          <p className="text-sm text-text-2">
            {tf("agency")} · {tf("government")}
          </p>
          <p className="text-sm text-text">
            {tf("address")} · {tf("email")} · {tf("phone")}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button asChild>
              <Link href="/inquiry">{t("ctaInquiry")}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/kebijakan-privasi">{t("ctaPrivacy")}</Link>
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
