import "server-only";

export type CaptchaResult = { ok: boolean; skipped?: boolean };

/**
 * Verifikasi Cloudflare Turnstile bila `TURNSTILE_SECRET_KEY` diset.
 * Jika tidak diset (lingkungan lokal / akademik), pemeriksaan dilewati agar
 * form tetap bisa diuji tanpa kredensial pihak ketiga.
 */
export async function verifyCaptcha(
  token: string | null | undefined,
  remoteIp?: string,
): Promise<CaptchaResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    return { ok: true, skipped: true };
  }
  if (!token || token.length < 10) {
    return { ok: false };
  }

  try {
    const body = new URLSearchParams({ secret, response: token });
    if (remoteIp && remoteIp !== "unknown") {
      body.set("remoteip", remoteIp);
    }
    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body,
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as { success?: boolean };
    return { ok: Boolean(data.success) };
  } catch (error) {
    console.error("[captcha]", error);
    return { ok: false };
  }
}
