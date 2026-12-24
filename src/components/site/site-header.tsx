import { getLocale, getTranslations } from "next-intl/server";
import { getPathname, Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth/session";
import { getNavPreview, type NavPanel } from "@/lib/data/nav";
import { DesktopNav } from "./desktop-nav";
import { HeaderShell } from "./header-shell";
import { LocaleSwitcher } from "./locale-switcher";
import { MobileNav } from "./mobile-nav";
import { buildNav } from "./nav-items";
import { NavSearch } from "./nav-search";
import { SiteLogo } from "./site-logo";
import { UserMenu } from "./user-menu";

export async function SiteHeader() {
  const locale = (await getLocale()) as Locale;
  // Sesi dibaca lebih dulu: cookies() menghentikan prerender saat build,
  // jadi pratinjau tidak pernah menyentuh database di sana.
  const user = await getCurrentUser();
  const [t, tk, tu, tp, preview] = await Promise.all([
    getTranslations("nav"),
    getTranslations("kerangka.menu"),
    getTranslations("auth.userMenu"),
    getTranslations("kerangka.pratinjau"),
    getNavPreview(locale),
  ]);
  const items = buildNav((key) => tk(key as Parameters<typeof tk>[0]));
  const jumlah = (x: { nama: string; jumlah: number }) => ({
    kiri: x.nama,
    kanan: tp("peluang", { n: x.jumlah }),
  });
  const panel: NavPanel | null = preview && {
    wilayah: tp("wilayah", { n: preview.jumlahKecamatan }),
    baris: {
      sektor: preview.sektor.map(jumlah),
      lokasi: preview.lokasi.map(jumlah),
      prosedur: preview.prosedur.map((x, i) => ({ kiri: `${i + 1}. ${x.judul}` })),
      edukasi: preview.edukasi.map((x) => ({
        kiri: x.judul,
        kanan: tp("menit", { n: x.menit }),
      })),
      faq: preview.faq.map((x) => ({ kiri: x.tanya })),
    },
  };
  const localeNames = { id: t("langId"), en: t("langEn") };
  const userSummary = user
    ? { name: user.name ?? "", email: user.email, role: user.role }
    : null;

  return (
    <HeaderShell>
      <SiteLogo label={t("logoLabel")} priority />

      <DesktopNav items={items} label={t("mainLabel")} panel={panel} />

      <div className="nav-kanan">
        <NavSearch action={getPathname({ href: "/peluang", locale })} />
        <Link href="/lacak" className="nav-lacak nav-desktop">
          {tk("lacak")}
        </Link>
        <LocaleSwitcher names={localeNames} />
        {userSummary ? (
          <UserMenu
            user={userSummary}
            className="nav-desktop"
            labels={{
              account: tu("account"),
              dashboard: tu("dashboard"),
              logout: tu("logout"),
              roleLabel: tu(`roles.${userSummary.role}`),
            }}
          />
        ) : (
          <Link href="/masuk" className="nav-tombol nav-masuk nav-desktop">
            {tk("masuk")}
          </Link>
        )}
        <MobileNav
          items={items}
          localeNames={localeNames}
          user={userSummary}
          labels={{
            open: t("openMenu"),
            close: t("closeMenu"),
            nav: t("mainLabel"),
            language: t("language"),
            track: tk("lacak"),
            login: tk("masuk"),
            account: tu("account"),
            dashboard: tu("dashboard"),
            logout: tu("logout"),
          }}
        />
      </div>
    </HeaderShell>
  );
}
