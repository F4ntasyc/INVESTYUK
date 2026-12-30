"use server";

import bcrypt from "bcryptjs";
import { hasLocale } from "next-intl";
import { z } from "zod";
import { redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { writeAudit } from "@/lib/audit";
import { safeNext } from "@/lib/auth/safe-next";
import { createSession, destroySession } from "@/lib/auth/session";
import { consumeToken, issueToken } from "@/lib/auth/tokens";
import { getClientIp } from "@/lib/client-ip";
import { sendAuthEmail } from "@/lib/inquiry-mail";
import { appUrl } from "@/lib/mail";
import { prisma } from "@/lib/prisma";
import { batasLogin, rateLimit, rateLimitAlamat, resetBatasLogin } from "@/lib/rate-limit";

export type LoginState = { error?: "invalid" | "rateLimited" | "inactive"; retryAfterSec?: number };

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(190),
  password: z.string().min(1).max(200),
});

const registerSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().toLowerCase().email().max(190),
    password: z.string().min(10).max(200),
    confirmPassword: z.string().min(1).max(200),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "mismatch",
  });

const forgotSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(190),
});

const resetSchema = z
  .object({
    token: z.string().trim().min(32).max(128),
    password: z.string().min(10).max(200),
    confirmPassword: z.string().min(1).max(200),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "mismatch",
  });

// Hash palsu agar waktu respons sama bagi email yang tidak terdaftar.
const DUMMY_HASH = "$2b$10$CwTycUXWue0Thq9StjUM0uJ8.2m6Wz6h3m0m6n4kq3m5Kq5oJ4b5W";
const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 60 * 60 * 1000;

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const rawLocale = formData.get("locale");
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: "invalid" };

  const { email, password } = parsed.data;
  const ip = await getClientIp();
  const rl = batasLogin(ip, email);
  if (!rl.ok) return { error: "rateLimited", retryAfterSec: rl.retryAfterSec };

  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !user.passwordHash || !ok) {
    await writeAudit({ action: "auth.login_failed", entityType: "user", metadata: { email } });
    return { error: "invalid" };
  }
  if (!user.isActive) return { error: "inactive" };

  resetBatasLogin(ip, email);
  await createSession({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    agencyId: user.agencyId,
  });
  await writeAudit({ actorId: user.id, action: "auth.login", entityType: "user", entityId: user.id });

  const next = safeNext(formData.get("next"));
  redirect({
    href: next ?? (user.role === "INVESTOR" ? "/akun" : "/dashboard"),
    locale,
  });
  return {};
}

export async function logoutAction(formData: FormData) {
  const rawLocale = formData.get("locale");
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  await destroySession();
  redirect({ href: "/", locale });
}

export type RegisterState =
  | { status: "idle" }
  | { status: "ok" }
  | { status: "rateLimited"; retryAfterSec: number }
  | {
      status: "error";
      fieldErrors?: Partial<Record<"name" | "email" | "password" | "confirmPassword", boolean>>;
      generic?: boolean;
    };

export async function registerAction(
  _prev: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  const rawLocale = formData.get("locale");
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;

  const ip = await getClientIp();
  const rl = rateLimitAlamat("register", ip, 5, 60 * 60 * 1000);
  if (!rl.ok) return { status: "rateLimited", retryAfterSec: rl.retryAfterSec };

  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    const fieldErrors: Partial<Record<"name" | "email" | "password" | "confirmPassword", boolean>> = {};
    for (const issue of parsed.error.issues) {
      const k = issue.path[0];
      if (k === "name" || k === "email" || k === "password" || k === "confirmPassword") {
        fieldErrors[k] = true;
      }
    }
    return { status: "error", fieldErrors };
  }

  try {
    const { name, email, password } = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    // Cegah enumerasi akun: selalu kembalikan respons sukses yang sama.
    if (existing) {
      return { status: "ok" };
    }

    const passwordHash = await bcrypt.hash(password, 12);
    // Peran selalu INVESTOR (tidak pernah diambil dari input form).
    const user = await prisma.user.create({
      data: { name, email, passwordHash, role: "INVESTOR", isActive: true },
      select: { id: true },
    });

    const token = await issueToken("verify", email, VERIFY_TTL_MS);
    const verifyUrl = appUrl(
      `${locale === "en" ? "/en" : ""}/verifikasi-email?token=${encodeURIComponent(token)}`,
    );
    await sendAuthEmail({ to: email, name, locale, kind: "verify", actionUrl: verifyUrl });
    await writeAudit({ actorId: user.id, action: "auth.register", entityType: "user", entityId: user.id });

    return { status: "ok" };
  } catch (error) {
    console.error("[register]", error);
    return { status: "error", generic: true };
  }
}

export type ForgotState =
  | { status: "idle" }
  | { status: "ok" }
  | { status: "invalid" }
  | { status: "rateLimited"; retryAfterSec: number };

export async function forgotPasswordAction(
  _prev: ForgotState,
  formData: FormData,
): Promise<ForgotState> {
  const rawLocale = formData.get("locale");
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;

  const parsed = forgotSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return { status: "invalid" };

  const ip = await getClientIp();
  const rlIp = rateLimitAlamat("forgot:ip", ip, 5, 15 * 60 * 1000);
  if (!rlIp.ok) return { status: "rateLimited", retryAfterSec: rlIp.retryAfterSec };
  const rlEmail = rateLimit(`forgot:email:${parsed.data.email}`, 3, 15 * 60 * 1000);
  if (!rlEmail.ok) return { status: "rateLimited", retryAfterSec: rlEmail.retryAfterSec };

  try {
    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true, name: true, email: true, isActive: true },
    });
    if (user && user.isActive) {
      const token = await issueToken("reset", user.email, RESET_TTL_MS);
      const resetUrl = appUrl(
        `${locale === "en" ? "/en" : ""}/reset-password?token=${encodeURIComponent(token)}`,
      );
      await sendAuthEmail({
        to: user.email,
        name: user.name,
        locale,
        kind: "reset",
        actionUrl: resetUrl,
      });
      await writeAudit({
        actorId: user.id,
        action: "auth.reset_request",
        entityType: "user",
        entityId: user.id,
      });
    }
    return { status: "ok" };
  } catch (error) {
    console.error("[forgotPassword]", error);
    return { status: "ok" };
  }
}

export type ResetState =
  | { status: "idle" }
  | { status: "ok" }
  | { status: "invalidToken" }
  | { status: "rateLimited"; retryAfterSec: number }
  | { status: "error"; field?: "password" | "confirmPassword" };

export async function resetPasswordAction(
  _prev: ResetState,
  formData: FormData,
): Promise<ResetState> {
  const ip = await getClientIp();
  const rl = rateLimitAlamat("reset", ip, 10, 15 * 60 * 1000);
  if (!rl.ok) return { status: "rateLimited", retryAfterSec: rl.retryAfterSec };

  const parsed = resetSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    const path = parsed.error.issues[0]?.path[0];
    if (path === "password" || path === "confirmPassword") {
      return { status: "error", field: path };
    }
    return { status: "invalidToken" };
  }

  const email = await consumeToken("reset", parsed.data.token);
  if (!email) return { status: "invalidToken" };

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const user = await prisma.user.update({
    where: { email },
    data: { passwordHash },
    select: { id: true },
  });

  await writeAudit({
    actorId: user.id,
    action: "auth.reset_complete",
    entityType: "user",
    entityId: user.id,
  });

  return { status: "ok" };
}
