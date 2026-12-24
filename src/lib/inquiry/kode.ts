/** Merapikan kode yang diketik atau ditempel menjadi bentuk INV-XXXX-XXXX-XX. */
export function rapiKode(teks: string): string {
  const huruf = teks.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if ("INV".startsWith(huruf)) return huruf;
  const isi = huruf.replace(/^INV/, "").slice(0, 10);
  return ["INV", isi.slice(0, 4), isi.slice(4, 8), isi.slice(8)].filter(Boolean).join("-");
}
