"use client";

import {
  Briefcase,
  FileText,
  Inbox,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Shield,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Link, usePathname } from "@/i18n/navigation";
import { logoutAction } from "@/lib/actions/auth";
import { hapusIsian } from "@/lib/inquiry/simpanan-isian";
import type { Role } from "@/generated/prisma/client";
import { DASHBOARD_NAV, type DashboardNavItem } from "./nav";

const ICONS: Record<DashboardNavItem["key"], React.ComponentType<{ className?: string }>> = {
  overview: LayoutDashboard,
  opportunities: Briefcase,
  inquiries: Inbox,
  sectors: Layers,
  content: FileText,
  users: Users,
  deletion: Trash2,
  ai: Sparkles,
  audit: Shield,
};

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarContent({
  user,
  onNavigate,
}: {
  user: { name: string; email: string; role: Role };
  onNavigate?: () => void;
}) {
  const t = useTranslations("dashboard");
  const pathname = usePathname();
  const locale = useLocale();
  const items = DASHBOARD_NAV.filter((item) => item.roles.includes(user.role));

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border px-5 py-4">
        <p className="font-heading text-sm font-extrabold text-navy">{t("brand")}</p>
        <p className="mt-0.5 truncate text-xs text-text-2">{t(`roles.${user.role}`)}</p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {items.map((item) => {
          const Icon = ICONS[item.key];
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.key}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-touch items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                active
                  ? "bg-navy text-white"
                  : "text-navy hover:bg-section",
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span>{t(`nav.${item.key}`)}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-4">
        <p className="truncate text-sm font-semibold text-navy">{user.name || user.email}</p>
        <p className="truncate text-xs text-text-2">{user.email}</p>
        <form action={logoutAction} onSubmit={hapusIsian} className="mt-3">
          <input type="hidden" name="locale" value={locale} />
          <Button type="submit" variant="outline" size="sm" className="w-full justify-start">
            <LogOut aria-hidden className="size-4" />
            {t("logout")}
          </Button>
        </form>
      </div>
    </div>
  );
}

export function DashboardShell({
  user,
  children,
}: {
  user: { name: string; email: string; role: Role };
  children: React.ReactNode;
}) {
  const t = useTranslations("dashboard");

  return (
    <div className="min-h-[calc(100dvh-var(--nav-h))] bg-section">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col lg:flex-row">
        {/* Mobile topbar */}
        <div className="flex items-center justify-between border-b border-border bg-white px-4 py-3 lg:hidden">
          <p className="font-heading text-sm font-extrabold text-navy">{t("brand")}</p>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm">
                <Menu aria-hidden className="size-4" />
                {t("openMenu")}
              </Button>
            </SheetTrigger>
            <SheetContent side="left" showCloseButton={false} className="w-72 p-0">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <SheetTitle className="font-heading text-sm text-navy">{t("brand")}</SheetTitle>
                <SheetClose asChild>
                  <Button variant="ghost" size="icon" aria-label={t("closeMenu")}>
                    <X aria-hidden className="size-5" />
                  </Button>
                </SheetClose>
              </div>
              <SidebarContent user={user} />
            </SheetContent>
          </Sheet>
        </div>

        {/* Desktop sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-border bg-white lg:block">
          <div className="sticky top-(--nav-h-kecil) h-[calc(100dvh-var(--nav-h))]">
            <SidebarContent user={user} />
          </div>
        </aside>

        {/* Main content */}
        <div className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</div>
      </div>
    </div>
  );
}
