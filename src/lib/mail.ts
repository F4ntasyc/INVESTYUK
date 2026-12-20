import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

const globalForMail = globalThis as unknown as {
  mailer?: Transporter;
};

function transporter() {
  return (globalForMail.mailer ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? "localhost",
    port: Number(process.env.SMTP_PORT ?? 1025),
    secure: false,
    connectionTimeout: 4000,
    greetingTimeout: 4000,
    socketTimeout: 6000,
  }));
}

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}

/** Kirim email. Mengembalikan false (tidak melempar) bila SMTP gagal. */
export async function sendMail(opts: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}): Promise<boolean> {
  try {
    await transporter().sendMail({
      from: process.env.MAIL_FROM ?? "INVESTYUK <no-reply@investyuk.local>",
      ...opts,
    });
    return true;
  } catch (error) {
    console.error("[mail]", error);
    return false;
  }
}

export function appUrl(path = "") {
  return `${process.env.AUTH_URL ?? "http://localhost:3000"}${path}`;
}
