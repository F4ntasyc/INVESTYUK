import "server-only";
import type { InquiryStatus } from "@/generated/prisma/client";
import type { Locale } from "@/i18n/routing";
import { appUrl, escapeHtml, sendMail } from "@/lib/mail";

const STATUS_LABELS: Record<Locale, Record<InquiryStatus, string>> = {
  id: {
    NEW: "Baru",
    IN_PROGRESS: "Diproses",
    REPLIED: "Dibalas",
    DONE: "Selesai",
  },
  en: {
    NEW: "New",
    IN_PROGRESS: "In Progress",
    REPLIED: "Replied",
    DONE: "Completed",
  },
};

function wrapHtml(title: string, bodyHtml: string, footer: string) {
  return `<!doctype html>
<html>
  <body style="font-family:Arial,sans-serif;background:#f6f8fb;margin:0;padding:24px;color:#0f172a;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
      <div style="background:#0b2545;color:#ffffff;padding:20px 24px;">
        <strong style="font-size:16px;">INVESTYUK · Pemerintah Kabupaten ABC</strong>
      </div>
      <div style="padding:24px;line-height:1.6;font-size:14px;">
        <h1 style="font-size:18px;margin:0 0 12px;color:#0b2545;">${escapeHtml(title)}</h1>
        ${bodyHtml}
      </div>
      <div style="padding:16px 24px;background:#f6f8fb;font-size:12px;color:#475569;">
        ${escapeHtml(footer)}
      </div>
    </div>
  </body>
</html>`;
}

export async function sendInquiryUpdateEmail(opts: {
  to: string;
  name: string;
  trackingCode: string;
  locale: Locale;
  kind: "created" | "status" | "reply";
  status?: InquiryStatus;
  message?: string;
}): Promise<boolean> {
  const en = opts.locale === "en";
  const trackUrl = appUrl(
    `${en ? "/en" : ""}/lacak?kode=${encodeURIComponent(opts.trackingCode)}`,
  );
  const statusLabel = opts.status ? STATUS_LABELS[opts.locale][opts.status] : "";
  const greeting = en ? `Hello ${opts.name},` : `Halo ${opts.name},`;
  const footer = en
    ? "This is an automated message from INVESTYUK (academic simulation, fictional Regency ABC)."
    : "Email ini dikirim otomatis oleh INVESTYUK (simulasi akademik, Kabupaten ABC fiktif).";

  let subject = "";
  let heading = "";
  let intro = "";

  if (opts.kind === "created") {
    subject = en
      ? `[INVESTYUK] Inquiry Received — ${opts.trackingCode}`
      : `[INVESTYUK] Inquiry Diterima — ${opts.trackingCode}`;
    heading = en ? "Your inquiry has been received" : "Inquiry Anda telah diterima";
    intro = en
      ? "Thank you for contacting us. Save the tracking code below and use the same email address to check follow-up progress."
      : "Terima kasih telah menghubungi kami. Simpan kode tracking berikut dan gunakan alamat email yang sama untuk memantau tindak lanjut.";
  } else if (opts.kind === "status") {
    subject = en
      ? `[INVESTYUK] Status Updated (${statusLabel}) — ${opts.trackingCode}`
      : `[INVESTYUK] Status Diperbarui (${statusLabel}) — ${opts.trackingCode}`;
    heading = en
      ? `Inquiry status: ${statusLabel}`
      : `Status inquiry: ${statusLabel}`;
    intro = en
      ? "There is a status update on your investment inquiry."
      : "Ada pembaruan status pada inquiry investasi Anda.";
  } else {
    subject = en
      ? `[INVESTYUK] New Reply — ${opts.trackingCode}`
      : `[INVESTYUK] Balasan Baru — ${opts.trackingCode}`;
    heading = en ? "You have a new reply" : "Ada balasan baru untuk inquiry Anda";
    intro = en
      ? "Our regional agency team has responded to your inquiry."
      : "Tim dinas terkait telah menanggapi inquiry Anda.";
  }

  const extraText = opts.message ? `\n\n${opts.message}` : "";
  const text = [
    greeting,
    "",
    intro,
    `${en ? "Tracking code" : "Kode tracking"}: ${opts.trackingCode}`,
    statusLabel ? `${en ? "Status" : "Status"}: ${statusLabel}` : "",
    extraText.trim(),
    "",
    `${en ? "Track here" : "Lacak di sini"}: ${trackUrl}`,
    "",
    footer,
  ]
    .filter(Boolean)
    .join("\n");

  const bodyHtml = `
    <p>${escapeHtml(greeting)}</p>
    <p>${escapeHtml(intro)}</p>
    <div style="margin:16px 0;padding:14px 16px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;">
      <div style="font-size:12px;color:#475569;">${en ? "Tracking code" : "Kode tracking"}</div>
      <div style="font-size:20px;font-weight:bold;letter-spacing:0.06em;color:#0b2545;">${escapeHtml(opts.trackingCode)}</div>
      ${statusLabel ? `<div style="margin-top:6px;font-size:13px;"><strong>${en ? "Status" : "Status"}:</strong> ${escapeHtml(statusLabel)}</div>` : ""}
    </div>
    ${
      opts.message
        ? `<div style="margin:16px 0;padding:12px 14px;background:#f6f8fb;border-left:4px solid #2563eb;white-space:pre-line;">${escapeHtml(opts.message)}</div>`
        : ""
    }
    <p style="margin-top:20px;">
      <a href="${escapeHtml(trackUrl)}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:bold;padding:11px 22px;border-radius:999px;">
        ${en ? "Track Inquiry" : "Lacak Inquiry"}
      </a>
    </p>`;

  return sendMail({
    to: opts.to,
    subject,
    text,
    html: wrapHtml(heading, bodyHtml, footer),
  });
}

export async function sendAuthEmail(opts: {
  to: string;
  name?: string | null;
  locale: Locale;
  kind: "verify" | "reset" | "invite";
  actionUrl: string;
}): Promise<boolean> {
  const en = opts.locale === "en";
  const displayName = opts.name?.trim() || (en ? "User" : "Pengguna");
  const greeting = en ? `Hello ${displayName},` : `Halo ${displayName},`;
  const footer = en
    ? "If you did not request this email, you can safely ignore it."
    : "Jika Anda tidak meminta email ini, silakan abaikan.";

  const copy = {
    verify: {
      subject: en ? "[INVESTYUK] Verify your email" : "[INVESTYUK] Verifikasi email Anda",
      heading: en ? "Verify your email address" : "Verifikasi alamat email Anda",
      intro: en
        ? "Click the button below to verify your email address. This link expires in 24 hours."
        : "Klik tombol di bawah untuk memverifikasi email Anda. Tautan ini berlaku selama 24 jam.",
      cta: en ? "Verify Email" : "Verifikasi Email",
    },
    reset: {
      subject: en ? "[INVESTYUK] Reset your password" : "[INVESTYUK] Atur ulang kata sandi",
      heading: en ? "Password reset request" : "Permintaan atur ulang kata sandi",
      intro: en
        ? "Click the button below to choose a new password. This link expires in 1 hour."
        : "Klik tombol di bawah untuk membuat kata sandi baru. Tautan ini berlaku selama 1 jam.",
      cta: en ? "Reset Password" : "Atur Ulang Kata Sandi",
    },
    invite: {
      subject: en ? "[INVESTYUK] Your staff account is ready" : "[INVESTYUK] Akun pengelola Anda siap digunakan",
      heading: en ? "Set your INVESTYUK password" : "Buat kata sandi akun INVESTYUK",
      intro: en
        ? "An administrator created an INVESTYUK account for you. Click the button below to set your password (valid for 7 days)."
        : "Admin telah membuat akun INVESTYUK untuk Anda. Klik tombol di bawah untuk mengatur kata sandi (berlaku 7 hari).",
      cta: en ? "Set Password" : "Atur Kata Sandi",
    },
  }[opts.kind];

  const text = `${greeting}\n\n${copy.intro}\n\n${opts.actionUrl}\n\n${footer}`;
  const bodyHtml = `
    <p>${escapeHtml(greeting)}</p>
    <p>${escapeHtml(copy.intro)}</p>
    <p style="margin:20px 0;">
      <a href="${escapeHtml(opts.actionUrl)}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:bold;padding:11px 22px;border-radius:999px;">
        ${escapeHtml(copy.cta)}
      </a>
    </p>
    <p style="font-size:12px;color:#475569;word-break:break-all;">${escapeHtml(opts.actionUrl)}</p>`;

  return sendMail({
    to: opts.to,
    subject: copy.subject,
    text,
    html: wrapHtml(copy.heading, bodyHtml, footer),
  });
}

export async function sendDeletionConfirmEmail(opts: {
  to: string;
  locale: Locale;
}): Promise<boolean> {
  const en = opts.locale === "en";
  const subject = en
    ? "[INVESTYUK] Your data deletion request has been processed"
    : "[INVESTYUK] Permintaan penghapusan data telah diproses";
  const heading = en
    ? "Personal data anonymized"
    : "Data pribadi telah dianonimkan";
  const body = en
    ? "Your personal data linked to this email address on INVESTYUK (inquiries and/or investor account) has been anonymized in accordance with your request."
    : "Data pribadi yang terkait dengan alamat email ini di INVESTYUK (inquiry dan/atau akun investor) telah dianonimkan sesuai permintaan Anda.";
  const footer = en
    ? "INVESTYUK · Personal Data Protection (academic simulation)"
    : "INVESTYUK · Pelindungan Data Pribadi (simulasi akademik)";

  return sendMail({
    to: opts.to,
    subject,
    text: `${heading}\n\n${body}\n\n${footer}`,
    html: wrapHtml(heading, `<p>${escapeHtml(body)}</p>`, footer),
  });
}
