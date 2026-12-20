import type { Role } from "@/generated/prisma/client";

export type DashboardNavItem = {
  key:
    | "overview"
    | "opportunities"
    | "inquiries"
    | "sectors"
    | "content"
    | "users"
    | "deletion"
    | "ai"
    | "audit";
  href: string;
  roles: Role[];
};

export const DASHBOARD_NAV: DashboardNavItem[] = [
  { key: "overview", href: "/dashboard", roles: ["DINAS", "ADMIN"] },
  { key: "opportunities", href: "/dashboard/peluang", roles: ["DINAS", "ADMIN"] },
  { key: "inquiries", href: "/dashboard/inquiry", roles: ["DINAS", "ADMIN"] },
  { key: "sectors", href: "/dashboard/sektor", roles: ["ADMIN"] },
  { key: "content", href: "/dashboard/konten", roles: ["ADMIN"] },
  { key: "users", href: "/dashboard/pengguna", roles: ["ADMIN"] },
  { key: "deletion", href: "/dashboard/hapus-data", roles: ["ADMIN"] },
  { key: "ai", href: "/dashboard/ai", roles: ["ADMIN"] },
  { key: "audit", href: "/dashboard/audit", roles: ["ADMIN"] },
];
