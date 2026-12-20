// Sesi JWT (HS256) disimpan di cookie httpOnly. Peran ada di database dan
// disalin ke token saat login; untuk area dashboard selalu gunakan
// `requireRole` (memuat ulang pengguna dari DB: cek isActive & peran terbaru).
import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Role } from "@/generated/prisma/client";
import { redirect } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { prisma } from "@/lib/prisma";

export const SESSION_COOKIE = "investyuk_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export type SessionUser = {
  id: string;
  name: string | null;
  email: string;
  role: Role;
  agencyId: number | null;
};

function secretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET belum diatur di .env");
  }
  return new TextEncoder().encode(secret);
}

export async function createSession(user: SessionUser) {
  const token = await new SignJWT({
    role: user.role,
    agencyId: user.agencyId,
    name: user.name,
    email: user.email,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(secretKey());

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Isi token (tanpa query DB). Null bila tidak login / token tidak valid. */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      algorithms: ["HS256"],
    });
    if (!payload.sub) return null;
    return {
      id: payload.sub,
      name: (payload.name as string | null) ?? null,
      email: String(payload.email),
      role: payload.role as Role,
      agencyId: (payload.agencyId as number | null) ?? null,
    };
  } catch {
    return null;
  }
});

/** Pengguna terkini dari DB (null bila tidak login atau akun dinonaktifkan). */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const session = await getSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { id: true, name: true, email: true, role: true, agencyId: true, isActive: true },
  });
  if (!user || !user.isActive) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role, agencyId: user.agencyId };
}
);

/**
 * Guard di server. Belum login -> redirect ke /masuk?next=...
 * Sudah login tapi peran tidak cocok -> redirect ke beranda.
 */
export async function requireRole(
  roles: Role[],
  opts: { locale?: Locale; next?: string } = {},
): Promise<SessionUser> {
  const locale = opts.locale ?? routing.defaultLocale;
  const user = await getCurrentUser();
  if (!user) {
    redirect({
      href: opts.next
        ? { pathname: "/masuk", query: { next: opts.next } }
        : "/masuk",
      locale,
    });
    throw new Error("unreachable");
  }
  if (!roles.includes(user.role)) {
    redirect({ href: "/", locale });
    throw new Error("unreachable");
  }
  return user;
}

export const STAFF_ROLES: Role[] = ["DINAS", "ADMIN"];
