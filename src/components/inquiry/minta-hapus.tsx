"use client";

import { useTranslations } from "next-intl";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { submitDeletionRequestAction, type DeletionRequestState } from "@/lib/actions/inquiry";
import { isi } from "@/lib/teks";

/** Permintaan hapus data dari hasil pelacakan: konfirmasi dulu, baru dikirim. */
export function MintaHapus({ kode, email }: { kode: string; email: string }) {
  const t = useTranslations("track.deletion");
  const tl = useTranslations("legal.privacy.deletion");
  const [state, kirim, mengirim] = useActionState<DeletionRequestState, FormData>(
    submitDeletionRequestAction,
    { status: "idle" },
  );
  const [buka, setBuka] = useState(false);
  const pembuka = useRef<HTMLButtonElement>(null);
  const setuju = useRef<HTMLButtonElement>(null);
  const selesai = useRef<HTMLDivElement>(null);
  const pernahBuka = useRef(false);

  useEffect(() => {
    if (buka) setuju.current?.focus();
    else if (pernahBuka.current) pembuka.current?.focus();
    pernahBuka.current ||= buka;
  }, [buka]);
  useEffect(() => {
    if (state.status === "ok") selesai.current?.focus();
  }, [state]);

  if (state.status === "ok") {
    return (
      <div ref={selesai} className="lacak-hapus" tabIndex={-1}>
        <div className="lacak-yakin">
          <b>{tl("successTitle")}</b>
          <p>{tl("successBody")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="lacak-hapus">
      <Link className="tautan tanpa-js" href="/kebijakan-privasi#hapus-data">
        {t("ask")}
      </Link>
      {buka ? (
        <div className="lacak-yakin" role="group" aria-labelledby="hapus-ket">
          <p id="hapus-ket">{t("confirm")}</p>
          <div>
            <button
              ref={setuju}
              type="button"
              className="tombol"
              aria-disabled={mengirim}
              onClick={() => {
                if (mengirim) return;
                const data = new FormData();
                data.set("email", email);
                data.set("trackingCode", kode);
                startTransition(() => kirim(data));
              }}
            >
              {mengirim ? tl("pending") : t("yes")}
            </button>
            <button type="button" className="tombol tombol-putih" onClick={() => setBuka(false)}>
              {t("cancel")}
            </button>
          </div>
          {state.status !== "idle" && !mengirim ? (
            <p role="alert" className="salah">
              {state.status === "rateLimited"
                ? isi(tl.raw("errorRateLimited"), {
                    minutes: Math.max(1, Math.ceil(state.retryAfterSec / 60)),
                  })
                : state.status === "invalid"
                  ? tl("errorInvalid")
                  : tl("errorGeneric")}
            </p>
          ) : null}
        </div>
      ) : (
        <button
          ref={pembuka}
          type="button"
          className="tautan perlu-js"
          onClick={() => setBuka(true)}
        >
          {t("ask")}
        </button>
      )}
    </div>
  );
}
