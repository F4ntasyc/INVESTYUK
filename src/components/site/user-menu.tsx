"use client";

import { ChevronDown, LayoutDashboard, LogOut, User } from "lucide-react";
import { useLocale } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link } from "@/i18n/navigation";
import { logoutAction } from "@/lib/actions/auth";
import type { Role } from "@/generated/prisma/client";

type Props = {
  user: { name: string; email: string; role: Role };
  labels: {
    account: string;
    dashboard: string;
    logout: string;
    roleLabel: string;
  };
  className?: string;
};

export function UserMenu({ user, labels, className }: Props) {
  const locale = useLocale();
  const isStaff = user.role === "ADMIN" || user.role === "DINAS";

  return (
    <div className={className}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="max-w-48 gap-2 px-3">
            <User aria-hidden className="size-4 shrink-0" />
            <span className="truncate">{user.name || user.email}</span>
            <ChevronDown aria-hidden className="size-4 shrink-0 opacity-70" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="flex flex-col gap-0.5 font-normal">
            <span className="truncate text-sm font-semibold text-navy">
              {user.name || user.email}
            </span>
            <span className="truncate text-xs text-text-2">{labels.roleLabel}</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {isStaff ? (
            <DropdownMenuItem asChild className="min-h-touch cursor-pointer">
              <Link href="/dashboard">
                <LayoutDashboard aria-hidden className="size-4" />
                {labels.dashboard}
              </Link>
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem asChild className="min-h-touch cursor-pointer">
            <Link href="/akun">
              <User aria-hidden className="size-4" />
              {labels.account}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <form action={logoutAction}>
            <input type="hidden" name="locale" value={locale} />
            <button
              type="submit"
              className="flex min-h-touch w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm font-medium text-destructive transition-colors hover:bg-tint-pink focus-visible:outline-none"
            >
              <LogOut aria-hidden className="size-4" />
              {labels.logout}
            </button>
          </form>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
