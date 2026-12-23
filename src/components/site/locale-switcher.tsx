"use client";

import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { cn } from "cn";
import { Link, usePathname } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";

type Props = { names: Record<Locale, string>; className?: string };

const short: Record<Locale, string> = { id: "ID", en: "EN" };

function Links({ names, className, query }: Props & { query?: Record<string, string> }) {
  const pathname = usePathname();
  const current = useLocale() as Locale;

  return (
    <div className={cn("nav-bahasa", className)}>
      {routing.locales.map((locale) =>
        locale === current ? (
          <span key={locale} aria-current="true">
            {short[locale]}
            <span className="sr-only"> {names[locale]}</span>
          </span>
        ) : (
          <Link key={locale} href={{ pathname, query }} locale={locale} hrefLang={locale}>
            <span lang={locale}>{short[locale]}</span>
            <span lang={locale} className="sr-only">
              {" "}
              {names[locale]}
            </span>
          </Link>
        ),
      )}
    </div>
  );
}

function LinksWithQuery(props: Props) {
  const params = useSearchParams();
  const query = Object.fromEntries(params.entries());
  return <Links {...props} query={query} />;
}

/** ID EN, tetap di halaman yang sama (termasuk query, mis. ?q=...). */
export function LocaleSwitcher(props: Props) {
  return (
    <Suspense fallback={<Links {...props} />}>
      <LinksWithQuery {...props} />
    </Suspense>
  );
}
