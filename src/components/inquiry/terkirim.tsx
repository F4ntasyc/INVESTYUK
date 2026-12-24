"use client";

import { Check, Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { PetaKabupaten } from "@/components/site/peta-kabupaten";
import { Link } from "@/i18n/navigation";
import { isi } from "@/lib/teks";
import { HurufKode } from "./huruf-kode";

/** Layar setelah inquiry tersimpan: kodenya paling besar, lalu cara menyalin dan melacaknya. */
export function Terkirim({
  kode,
  email,
  emailTerkirim,
  ulang,
}: {
  kode: string;
  email: string;
  emailTerkirim: boolean;
  /** Alamat form kosong. */
  ulang: string;
}) {
  const t = useTranslations("inquiry.success");
  const [status, setStatus] = useState<"copy" | "copied" | "copyFailed">("copy");
  const bagian = useRef<HTMLElement>(null);
  const teksKode = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    bagian.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (status === "copy") return;
    const jam = setTimeout(() => setStatus("copy"), 2600);
    return () => clearTimeout(jam);
  }, [status]);

  const salin = async () => {
    try {
      await navigator.clipboard.writeText(kode);
      setStatus("copied");
    } catch {
      const pilih = getSelection();
      const jangkauan = document.createRange();
      if (teksKode.current?.lastElementChild) {
        jangkauan.selectNodeContents(teksKode.current.lastElementChild);
        pilih?.removeAllRanges();
        pilih?.addRange(jangkauan);
      }
      setStatus("copyFailed");
    }
  };

  return (
    <>
      <section
        ref={bagian}
        className="terkirim"
        tabIndex={-1}
        aria-labelledby="terkirim-judul terkirim-kode"
      >
        <PetaKabupaten className="ajakan-peta" preserveAspectRatio="xMidYMid slice" />
        <div>
          <span className="terkirim-ikon">
            <Check aria-hidden />
          </span>
          <h1 id="terkirim-judul">{t("title")}</h1>
          <p>{t("body")}</p>
          <p ref={teksKode} className="terkirim-kode">
            <span id="terkirim-kode" className="sr-only" data-kode>
              {kode}
            </span>
            <HurufKode kode={kode} />
          </p>
          <div className="ajakan-tombol">
            <button type="button" className="tombol perlu-js" onClick={salin}>
              {status === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
              {t(status)}
            </button>
            <Link
              className="tombol tombol-garis"
              href={{ pathname: "/lacak", query: { kode } }}
              prefetch={false}
            >
              {t("trackCta")}
            </Link>
          </div>
          <span role="status" className="sr-only">
            {status === "copy" ? "" : t(status)}
          </span>
          <p className="terkirim-email">
            {emailTerkirim ? isi(t.raw("mailSent"), { email }) : t("mailFailed")}
          </p>
        </div>
      </section>
      <p className="terkirim-lagi">
        {/* Muat ulang penuh: form, waktu mulai, dan CAPTCHA-nya harus baru. */}
        <a className="tautan" href={ulang}>
          {t("newCta")}
        </a>
        <Link className="tautan" href="/peluang">
          {t("more")}
        </Link>
      </p>
    </>
  );
}
