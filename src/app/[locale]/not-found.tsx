import { ArrowLeft, SearchX } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { container } from "@/components/site/container";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export default async function NotFoundPage() {
  const t = await getTranslations("content.errors");

  return (
    <div className={`${container} flex flex-col items-start gap-5 py-20 sm:py-28`}>
      <span className="flex size-14 items-center justify-center rounded-2xl bg-tint-blue text-icon-blue">
        <SearchX aria-hidden className="size-7" />
      </span>
      <h1 className="text-4xl font-extrabold tracking-tight text-navy sm:text-5xl">
        404 · {t("notFoundTitle")}
      </h1>
      <p className="max-w-xl text-base leading-relaxed text-text-2">{t("notFoundBody")}</p>
      <Button asChild>
        <Link href="/">
          <ArrowLeft aria-hidden />
          {t("backHome")}
        </Link>
      </Button>
    </div>
  );
}
