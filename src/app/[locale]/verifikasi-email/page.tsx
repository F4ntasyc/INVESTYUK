import { CheckCircle2, XCircle } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { container } from "@/components/site/container";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { writeAudit } from "@/lib/audit";
import { consumeToken } from "@/lib/auth/tokens";
import { linkVerifiedInquiries } from "@/lib/data/account";
import { prisma } from "@/lib/prisma";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/verifikasi-email">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "auth" });
  return { title: t("verifyTitle"), robots: { index: false } };
}

export default async function VerifikasiEmailPage({
  params,
  searchParams,
}: PageProps<"/[locale]/verifikasi-email">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  await connection();

  const sp = await searchParams;
  const rawToken = typeof sp.token === "string" ? sp.token : "";
  const t = await getTranslations("auth");

  let verified = false;
  if (rawToken) {
    const email = await consumeToken("verify", rawToken);
    if (email) {
      const user = await prisma.user.findUnique({
        where: { email },
        select: { id: true, email: true },
      });
      if (user) {
        await prisma.user.update({
          where: { id: user.id },
          data: { emailVerified: new Date() },
        });
        await linkVerifiedInquiries(user.id, user.email);
        await writeAudit({
          actorId: user.id,
          action: "auth.email_verified",
          entityType: "user",
          entityId: user.id,
        });
        verified = true;
      }
    }
  }

  return (
    <div className={`${container} flex justify-center py-12 lg:py-16`}>
      <div className="w-full max-w-md space-y-5 rounded-card border border-border bg-white p-6 shadow-card sm:p-8">
        <span
          className={`flex size-12 items-center justify-center rounded-2xl ${
            verified ? "bg-tint-green text-icon-green" : "bg-tint-pink text-icon-pink"
          }`}
        >
          {verified ? <CheckCircle2 aria-hidden className="size-6" /> : <XCircle aria-hidden className="size-6" />}
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight">
          {verified ? t("verifySuccessTitle") : t("verifyInvalidTitle")}
        </h1>
        <p className="text-sm leading-relaxed text-text-2">
          {verified ? t("verifySuccessBody") : t("verifyInvalidBody")}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href={verified ? "/akun" : "/masuk"}>
              {verified ? t("verifyCtaAccount") : t("verifyCtaLogin")}
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
