import { Search } from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { images } from "@/config/images";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { container } from "./container";
import { DesktopNav } from "./desktop-nav";
import { HeaderShell } from "./header-shell";
import { LocaleSwitcher } from "./locale-switcher";
import { MobileNav } from "./mobile-nav";
import { buildNav } from "./nav-items";
import { UserMenu } from "./user-menu";

export async function SiteHeader() {
  const [t, tu, user] = await Promise.all([
    getTranslations("nav"),
    getTranslations("auth.userMenu"),
    getCurrentUser(),
  ]);
  const items = buildNav((key) => t(key as Parameters<typeof t>[0]));
  const localeNames = { id: t("langId"), en: t("langEn") };
  const userSummary = user
    ? { name: user.name ?? "", email: user.email, role: user.role }
    : null;

  return (
    <HeaderShell>
      <div className={`${container} flex h-16 items-center justify-between gap-4`}>
        <Link
          href="/"
          aria-label={t("logoLabel")}
          className="flex shrink-0 items-center gap-2 rounded-md"
        >
          {/* Ikon dekoratif: nama tautan berasal dari aria-label + teks merek. */}
          <Image
            src={images.logo.src}
            alt=""
            width={images.logo.width}
            height={images.logo.height}
            sizes="44px"
            className="size-10 sm:size-11"
            priority
          />
          <span className="font-heading text-xl font-extrabold tracking-tight text-navy sm:text-2xl">
            INVESTYUK
          </span>
        </Link>

        <DesktopNav items={items} label={t("mainLabel")} />

        <div className="flex items-center gap-1 sm:gap-2">
          <Button asChild variant="ghost" size="icon" className="text-navy">
            <Link href={{ pathname: "/peluang", query: { fokus: "cari" } }} aria-label={t("search")}>
              <Search aria-hidden className="size-5" />
            </Link>
          </Button>
          <Link
            href="/lacak"
            className="hidden min-h-touch items-center rounded-full px-2 text-sm font-medium whitespace-nowrap text-text-2 hover:text-blue xl:inline-flex"
          >
            {t("track")}
          </Link>
          <LocaleSwitcher names={localeNames} className="hidden xl:flex" />
          {userSummary ? (
            <UserMenu
              user={userSummary}
              className="hidden xl:block"
              labels={{
                account: tu("account"),
                dashboard: tu("dashboard"),
                logout: tu("logout"),
                roleLabel: tu(`roles.${userSummary.role}`),
              }}
            />
          ) : (
            <Button asChild variant="outline" size="sm" className="hidden px-5 xl:inline-flex">
              <Link href="/masuk">{t("login")}</Link>
            </Button>
          )}
          <MobileNav
            items={items}
            localeNames={localeNames}
            user={userSummary}
            labels={{
              open: t("openMenu"),
              close: t("closeMenu"),
              title: t("menuTitle"),
              nav: t("mainLabel"),
              language: t("language"),
              track: t("track"),
              login: t("login"),
              account: tu("account"),
              dashboard: tu("dashboard"),
              logout: tu("logout"),
            }}
          />
        </div>
      </div>
    </HeaderShell>
  );
}
