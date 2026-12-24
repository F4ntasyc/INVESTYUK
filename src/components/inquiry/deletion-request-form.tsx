"use client";

import { Check, CircleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { startTransition, useActionState, useEffect, useRef } from "react";
import { submitDeletionRequestAction, type DeletionRequestState } from "@/lib/actions/inquiry";
import { rapiKode } from "@/lib/inquiry/kode";
import { isi } from "@/lib/teks";
import { Kolom } from "./kolom";

/** Form hapus data. Jawabannya selalu sama, baik email itu terdaftar maupun tidak. */
export function DeletionRequestForm() {
  const t = useTranslations("legal.privacy.deletion");
  const [state, kirim, mengirim] = useActionState<DeletionRequestState, FormData>(
    submitDeletionRequestAction,
    { status: "idle" },
  );
  const hasil = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.status === "ok") hasil.current?.focus();
    else if (state.status !== "idle") document.getElementById("del-email")?.focus();
  }, [state]);

  if (state.status === "ok") {
    return (
      <div ref={hasil} className="legal-terkirim" tabIndex={-1} role="status">
        <h3>
          <Check aria-hidden />
          {t("successTitle")}
        </h3>
        <p>{t("successBody")}</p>
      </div>
    );
  }

  const salahEmail = !mengirim && state.status === "invalid" ? t("errorInvalid") : null;
  const gagal =
    mengirim || state.status === "idle" || state.status === "invalid"
      ? null
      : state.status === "rateLimited"
        ? isi(t.raw("errorRateLimited"), {
            minutes: Math.max(1, Math.ceil(state.retryAfterSec / 60)),
          })
        : t("errorGeneric");

  return (
    <form
      action={kirim}
      noValidate
      aria-busy={mengirim}
      onSubmit={(e) => {
        // Isian dipertahankan saat gagal; tanpa JavaScript form dikirim lewat `action`.
        e.preventDefault();
        if (mengirim) return;
        const data = new FormData(e.currentTarget);
        startTransition(() => kirim(data));
      }}
    >
      {gagal ? (
        <div className="gagal" role="alert">
          <CircleAlert aria-hidden />
          <p>{gagal}</p>
        </div>
      ) : null}
      <div className="iq-data">
        <Kolom
          id="del-email"
          name="email"
          type="email"
          label={t("emailLabel")}
          autoComplete="email"
          required
          maxLength={190}
          salah={salahEmail}
        />
        <Kolom
          id="del-code"
          name="trackingCode"
          label={t("codeLabel")}
          opsional={t("codeOptional")}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={40}
          placeholder="INV-XXXX-XXXX-XX"
          onBlur={(e) => {
            e.currentTarget.value = rapiKode(e.currentTarget.value);
          }}
        />
      </div>
      <button type="submit" className="tombol" aria-disabled={mengirim}>
        {mengirim ? t("pending") : t("submit")}
      </button>
    </form>
  );
}
