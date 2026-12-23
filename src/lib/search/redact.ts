// Penyamaran data pribadi sebelum kueri disimpan ke SearchLog.

const MAX_LENGTH = 500;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
// Deretan 8 digit atau lebih, boleh diawali "+" dan diselingi spasi/strip.
const PHONE_RE = /\+?\d(?:[\s-]*\d){7,}/g;

export function redactQuery(text: string): string {
  return String(text ?? "")
    .replace(EMAIL_RE, "[email]")
    .replace(PHONE_RE, "[telepon]")
    .slice(0, MAX_LENGTH);
}
