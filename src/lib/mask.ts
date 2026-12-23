// Masking kontak investor untuk perlindungan data pribadi (UU PDP / PRD Level B).

/** Contoh: "budi.santoso@gmail.com" -> "bu***@gm***.com". */
export function maskEmail(email: string | null | undefined): string {
  if (!email) return "—";
  const trimmed = email.trim();
  const at = trimmed.indexOf("@");
  if (at <= 0 || at === trimmed.length - 1) return "***";

  const local = trimmed.slice(0, at);
  const domain = trimmed.slice(at + 1);
  const maskedLocal =
    local.length <= 2 ? `${local[0] ?? "*"}***` : `${local.slice(0, 2)}***`;

  const dot = domain.lastIndexOf(".");
  if (dot <= 0) {
    return `${maskedLocal}@${domain.slice(0, 2)}***`;
  }
  const host = domain.slice(0, dot);
  const tld = domain.slice(dot);
  const maskedHost =
    host.length <= 2 ? `${host[0] ?? "*"}***` : `${host.slice(0, 2)}***`;
  return `${maskedLocal}@${maskedHost}${tld}`;
}

/** Contoh: "08123456789" -> "0812****89". */
export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return "—";
  const digits = phone.trim();
  if (digits.length <= 4) return "****";
  if (digits.length <= 7) {
    return `${digits.slice(0, 2)}***${digits.slice(-1)}`;
  }
  return `${digits.slice(0, 4)}****${digits.slice(-2)}`;
}
