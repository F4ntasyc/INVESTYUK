"use client";

import { Link as IkonTautan } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

/** Menyalin alamat halaman ini, termasuk pilihan pengunjung di dalamnya. */
export function SalinTautan({ className }: { className: string }) {
  const t = useTranslations("keputusan.umum");
  const [status, setStatus] = useState<"salin" | "tersalin" | "gagalSalin">("salin");

  useEffect(() => {
    if (status === "salin") return;
    const jam = setTimeout(() => setStatus("salin"), 2600);
    return () => clearTimeout(jam);
  }, [status]);

  return (
    <>
      <button
        type="button"
        className={`${className} perlu-js`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(location.href);
            setStatus("tersalin");
          } catch {
            setStatus("gagalSalin");
          }
        }}
      >
        <IkonTautan aria-hidden />
        {t(status)}
      </button>
      <span role="status" className="sr-only">
        {status === "salin" ? "" : t(status)}
      </span>
    </>
  );
}
