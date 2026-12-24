"use client";

import { CircleAlert } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { trackInquiryAction, type TrackLookupState } from "@/lib/actions/inquiry";
import { rapiKode } from "@/lib/inquiry/kode";
import { emailSah } from "@/lib/inquiry/periksa";
import { isi } from "@/lib/teks";
import { HasilLacak } from "./hasil-lacak";
import { Kolom } from "./kolom";

/** Form lacak dan hasilnya. Email hanya ada di memori halaman, tidak pernah di alamatnya. */
export function PanggungLacak({ kodeAwal }: { kodeAwal: string }) {
  const [putaran, setPutaran] = useState(0);
  return (
    <Lacak
      key={putaran}
      kodeAwal={putaran ? "" : kodeAwal}
      fokus={putaran > 0}
      onUlang={() => setPutaran(putaran + 1)}
    />
  );
}

function Lacak({
  kodeAwal,
  fokus,
  onUlang,
}: {
  kodeAwal: string;
  fokus: boolean;
  onUlang: () => void;
}) {
  const t = useTranslations("track");
  const locale = useLocale();
  const [state, lacak, mencari] = useActionState<TrackLookupState, FormData>(trackInquiryAction, {
    status: "idle",
  });
  const [email, setEmail] = useState("");
  // Kesalahan yang sudah terlihat di browser; hasil server lama tidak ditampilkan lagi.
  const [periksa, setPeriksa] = useState<"" | "salah" | "bersih">("");
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (fokus) document.getElementById("track-code")?.focus({ preventScroll: true });
  }, [fokus]);

  useEffect(() => {
    if (state.status !== "idle" && state.status !== "ok")
      document.getElementById("track-email")?.focus();
  }, [state]);

  if (state.status === "ok") {
    return <HasilLacak inquiry={state.inquiry} email={email} onUlang={onUlang} />;
  }

  const gagal =
    periksa === "salah" || (periksa === "" && state.status === "invalid")
      ? t("invalidInput")
      : periksa === "bersih" || mencari || state.status === "idle"
        ? null
        : state.status === "rateLimited"
          ? isi(t.raw("rateLimited"), { minutes: Math.max(1, Math.ceil(state.retryAfterSec / 60)) })
          : state.status === "error"
            ? t("genericError")
            : null;
  const takAda = periksa === "" && !mencari && state.status === "not_found";

  return (
    <div className="lacak-form">
      <h1>{t("title")}</h1>
      <p className="pengantar">{t("intro")}</p>
      <form
        ref={form}
        action={lacak}
        noValidate
        aria-busy={mencari}
        onChange={() => setPeriksa("bersih")}
        onSubmit={(e) => {
          // Seperti form inquiry: isian dipertahankan saat gagal.
          e.preventDefault();
          if (mencari) return;
          const data = new FormData(e.currentTarget);
          const kode = String(data.get("trackingCode") ?? "").trim();
          const surel = String(data.get("email") ?? "").trim();
          if (kode.length < 6 || !emailSah(surel)) {
            setPeriksa("salah");
            document.getElementById(kode.length < 6 ? "track-code" : "track-email")?.focus();
            return;
          }
          setPeriksa("");
          setEmail(surel);
          startTransition(() => lacak(data));
        }}
      >
        <input type="hidden" name="locale" value={locale} />
        {gagal || takAda ? (
          <div className="gagal" role="alert">
            <CircleAlert aria-hidden />
            <p>
              {takAda ? (
                <>
                  <b>{t("notFoundTitle")}.</b> {t("notFoundBody")}
                </>
              ) : (
                gagal
              )}
            </p>
          </div>
        ) : null}
        <Kolom
          id="track-code"
          name="trackingCode"
          label={t("codeLabel")}
          required
          maxLength={40}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder={t("codePlaceholder")}
          defaultValue={kodeAwal}
          onInput={(e) => {
            // Hanya saat kursor di ujung, supaya tidak melompat ketika memperbaiki bagian tengah.
            const el = e.currentTarget;
            if (el.selectionStart === el.value.length) el.value = rapiKode(el.value);
          }}
          onBlur={(e) => {
            e.currentTarget.value = rapiKode(e.currentTarget.value);
          }}
        />
        <Kolom
          id="track-email"
          name="email"
          type="email"
          label={t("emailLabel")}
          autoComplete="email"
          required
          maxLength={190}
          bantuan={t("privacyNote")}
        />
        <button type="submit" className="tombol" aria-disabled={mencari}>
          {mencari ? t("pending") : t("submit")}
        </button>
      </form>
      <Link className="tautan" href="/inquiry">
        {t("ctaInquiry")}
      </Link>
    </div>
  );
}
