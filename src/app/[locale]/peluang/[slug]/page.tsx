import {
  Building2,
  CheckCircle2,
  ChevronRight,
  MapPin,
  MessageSquare,
  ShieldAlert,
} from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { OpportunityGallery } from "@/components/content/opportunity-gallery";
import { JalanPeta, letakTitik } from "@/components/peta/jalan-peta";
import { PetaHidup } from "@/components/peta/peta-hidup";
import { CompareButton } from "@/components/site/compare-button";
import { container } from "@/components/site/container";
import { OpportunityCard } from "@/components/site/opportunity-card";
import { SaveButton } from "@/components/site/save-button";
import { SectorIcon } from "@/components/site/sector-icon";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth/session";
import { getOpportunityDetail } from "@/lib/data/content";
import { getLetakPin } from "@/lib/data/jelajah";
import { formatNumber } from "@/lib/format";
import { sectorColorClasses } from "@/lib/sector-colors";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/peluang/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const detail = await getOpportunityDetail(locale, slug);
  if (!detail) return {};
  return { title: detail.title, description: detail.summary };
}

export default async function PeluangDetailPage({
  params,
}: PageProps<"/[locale]/peluang/[slug]">) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const user = await getCurrentUser();
  const [detail, t, tb, tp, letak] = await Promise.all([
    getOpportunityDetail(locale, slug, user?.id),
    getTranslations("content.detail"),
    getTranslations("content.breadcrumb"),
    getTranslations("jelajah.peta"),
    getLetakPin(),
  ]);
  if (!detail) notFound();
  const pin = letak.get(detail.slug);

  const stats = [
    { label: t("value"), value: detail.value, highlight: true },
    { label: t("roi"), value: `${formatNumber(detail.estRoiPercent, locale)}%` },
    { label: t("payback"), value: t("years", { value: formatNumber(detail.paybackYears, locale) }) },
    {
      label: t("land"),
      value:
        detail.landAreaHa !== null
          ? t("hectares", { value: formatNumber(detail.landAreaHa, locale) })
          : t("na"),
    },
    {
      label: t("jobs"),
      value:
        detail.jobsEstimate !== null
          ? t("people", { value: formatNumber(detail.jobsEstimate, locale) })
          : t("na"),
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Project",
    name: detail.title,
    description: detail.summary,
    areaServed: `${detail.district.name}, Kabupaten ABC`,
    category: detail.sector.name,
  };

  return (
    <div className={`${container} py-8 pb-28 lg:py-12 lg:pb-16`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-text-2">
        <Link href="/" className="hover:text-blue">
          {tb("home")}
        </Link>
        <ChevronRight aria-hidden className="size-4" />
        <Link href="/peluang" className="hover:text-blue">
          {tb("opportunities")}
        </Link>
        <ChevronRight aria-hidden className="size-4" />
        <span className="font-medium text-navy" aria-current="page">
          {detail.title}
        </span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        {/* Kolom kiri */}
        <div className="min-w-0 space-y-8">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/sektor/${detail.sector.slug}`}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${sectorColorClasses[detail.sector.color]}`}
              >
                {detail.sector.name}
              </Link>
              {detail.clusterLabel ? (
                <span className="rounded-full bg-navy px-3 py-1 text-xs font-semibold text-white">
                  {t("cluster", { name: detail.clusterLabel })}
                </span>
              ) : null}
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
              {detail.title}
            </h1>
            <p className="flex items-center gap-1.5 text-sm text-text-2">
              <MapPin aria-hidden className="size-4 shrink-0 text-blue" />
              {detail.district.name}
              {detail.address ? ` · ${detail.address}` : ""}
            </p>
          </div>

          <OpportunityGallery images={detail.images} />

          <section className="space-y-3 rounded-card border border-border bg-white p-6 shadow-card">
            <h2 className="text-xl font-bold text-navy">{t("aboutTitle")}</h2>
            <p className="text-base font-medium leading-relaxed text-navy">{detail.summary}</p>
            <div className="space-y-4 text-base leading-relaxed whitespace-pre-line text-text">
              {detail.description}
            </div>
          </section>

          {detail.requirements.length > 0 ? (
            <section className="space-y-4 rounded-card border border-border bg-white p-6 shadow-card">
              <h2 className="text-xl font-bold text-navy">{t("requirementsTitle")}</h2>
              <ul className="space-y-3">
                {detail.requirements.map((req) => (
                  <li key={req.id} className="flex items-start gap-3 text-sm leading-relaxed text-text">
                    <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0 text-icon-green" />
                    <span>{req.text}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="space-y-4 rounded-card border border-border bg-white p-6 shadow-card">
            <h2 className="text-xl font-bold text-navy">{t("locationTitle")}</h2>
            <div className="peta-lokasi">
              <PetaHidup
                label={tp("lokasi", { kecamatan: detail.district.name })}
                gaya="datar"
                nyala={[detail.district.slug]}
                fokus={[detail.district.slug]}
                lapisan={<JalanPeta />}
              >
                {pin ? (
                  <span className="peta-titik pin" data-aktif="" style={letakTitik(pin)}>
                    <SectorIcon name={detail.sector.icon} />
                  </span>
                ) : null}
              </PetaHidup>
            </div>
            <p className="text-xs text-text-2">{tp("catatanSatu")}</p>
          </section>

          <section className="flex items-start gap-4 rounded-card border border-border bg-section p-5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-tint-blue text-icon-blue">
              <Building2 aria-hidden className="size-5" />
            </span>
            <div className="text-sm">
              <p className="font-semibold text-text-2">{t("agencyTitle")}</p>
              <p className="mt-0.5 font-bold text-navy">{detail.agency.name}</p>
              {detail.agency.email || detail.agency.phone ? (
                <p className="mt-1 text-text-2">
                  {[detail.agency.email, detail.agency.phone].filter(Boolean).join(" · ")}
                </p>
              ) : null}
            </div>
          </section>
        </div>

        {/* Kolom kanan sticky */}
        <aside>
          <div className="sticky top-20 space-y-5 rounded-card border border-border bg-white p-6 shadow-card">
            <dl className="divide-y divide-border">
              {stats.map((s) => (
                <div key={s.label} className="flex items-baseline justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <dt className="text-sm text-text-2">{s.label}</dt>
                  <dd
                    className={`text-right tabular-nums ${
                      s.highlight ? "text-xl font-extrabold text-navy" : "text-sm font-bold text-navy"
                    }`}
                  >
                    {s.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="space-y-2.5 border-t border-border pt-5">
              <Button asChild size="lg" className="w-full">
                <Link href={{ pathname: "/inquiry", query: { peluang: detail.slug } }}>
                  <MessageSquare aria-hidden />
                  {t("inquiryCta")}
                </Link>
              </Button>
              <SaveButton
                opportunityId={detail.id}
                initialSaved={detail.isSaved}
                isLoggedIn={Boolean(user)}
                className="w-full"
              />
              <CompareButton id={detail.id} />
            </div>

            <p className="flex items-start gap-2 rounded-xl bg-section p-3 text-xs leading-relaxed text-text-2">
              <ShieldAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-blue" />
              {t("disclaimer")}
            </p>
          </div>
        </aside>
      </div>

      {/* Peluang Serupa */}
      {detail.similar.length > 0 ? (
        <section className="mt-16 border-t border-border pt-12">
          <h2 className="text-2xl font-extrabold tracking-tight text-navy">
            {t("similarTitle")}
          </h2>
          <p className="mt-2 text-sm text-text-2">{t("similarSubtitle")}</p>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {detail.similar.map((card) => (
              <li key={card.id} className="flex">
                <OpportunityCard opportunity={card} className="w-full" />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Bar aksi bawah khusus ponsel */}
      <div className="fixed right-0 bottom-0 left-0 z-30 flex items-center justify-between gap-3 border-t border-border bg-white/95 px-4 py-3 shadow-[0_-4px_20px_rgb(11_37_69/0.08)] backdrop-blur lg:hidden">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-text-2">{t("value")}</p>
          <p className="truncate text-sm font-extrabold text-navy tabular-nums">{detail.value}</p>
        </div>
        <Button asChild size="sm">
          <Link href={{ pathname: "/inquiry", query: { peluang: detail.slug } }}>
            {t("inquiryCta")}
          </Link>
        </Button>
      </div>
    </div>
  );
}
