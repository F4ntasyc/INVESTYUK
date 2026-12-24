/** Email dan telepon dinas sebagai tautan langsung. */
export function KontakDinas({ email, telepon }: { email: string | null; telepon: string | null }) {
  if (!email && !telepon) return null;
  return (
    <p className="kontak-dinas">
      {email ? <a href={`mailto:${email}`}>{email}</a> : null}
      {telepon ? <a href={`tel:${telepon.replace(/[^\d+]/g, "")}`}>{telepon}</a> : null}
    </p>
  );
}
