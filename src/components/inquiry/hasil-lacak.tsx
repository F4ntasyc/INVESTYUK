"use client";

import { Check, Undo2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { KontakDinas } from "@/components/jelajah/kontak-dinas";
import { Link } from "@/i18n/navigation";
import type { TrackLookupState } from "@/lib/actions/inquiry";
import { selisihHari, TAHAP, tanggalTahap } from "@/lib/inquiry/tahap";
import { isi } from "@/lib/teks";
import { MintaHapus } from "./minta-hapus";
import { RingkasanPeluang } from "./ringkasan-peluang";

type Inquiry = Extract<TrackLookupState, { status: "ok" }>["inquiry"];

/** Hasil pelacakan: status sebagai judul, garis tahap, balasan, pertanyaan, dan riwayat. */
export function HasilLacak({
  inquiry: q,
  email,
  onUlang,
}: {
  inquiry: Inquiry;
  email: string;
  onUlang: () => void;
}) {
  const t = useTranslations("track");
  const locale = useLocale();
  const judul = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    judul.current?.focus({ preventScroll: true });
  }, []);

  const bahasa = locale === "en" ? "en-GB" : "id-ID";
  const pendek = new Intl.DateTimeFormat(bahasa, { day: "numeric", month: "short" });
  const tanggal = new Intl.DateTimeFormat(bahasa, { dateStyle: "medium" });
  const lengkap = new Intl.DateTimeFormat(bahasa, { dateStyle: "medium", timeStyle: "short" });
  const waktu = (iso: string, format = lengkap) => (
    <time dateTime={iso}>{format.format(new Date(iso))}</time>
  );

  const kini = TAHAP.indexOf(q.status);
  const tahap = tanggalTahap(q.status, q.createdAt, q.events);
  const balasan = q.events.filter((e) => e.type === "REPLIED" && e.message).reverse();
  // Dinas sudah disarankan sejak inquiry dibuat, tetapi baru benar menerima setelah diteruskan.
  const diteruskan = q.status !== "NEW" || q.events.some((e) => e.type === "ASSIGNED");
  const dinas = diteruskan ? q.agency : null;
  const namaDinas = dinas?.name ?? t("agencyFallback");
  const dibalas = q.events.find((e) => e.type === "REPLIED")?.createdAt ?? tahap[2];
  const hari = dibalas ? selisihHari(q.createdAt, dibalas) : 0;
  const peluang = q.opportunity;

  return (
    <div className="lacak">
      <header className="lacak-kepala">
        <button type="button" className="tautan perlu-js" onClick={onUlang}>
          <Undo2 aria-hidden />
          {t("back")}
        </button>
        <p>
          <span className="sr-only">{t("codeLabel")}: </span>
          {q.trackingCode}
        </p>
        <h1 ref={judul} tabIndex={-1}>
          {t(`heading.${q.status}`)}
        </h1>
      </header>

      <ol
        className="lacak-tahap"
        aria-label={t("stepLabel")}
        style={{ "--n": kini } as React.CSSProperties}
      >
        {TAHAP.map((s, i) => (
          <li
            key={s}
            data-lewat={i <= kini ? "" : undefined}
            aria-current={i === kini ? "step" : undefined}
          >
            <i aria-hidden>{i <= kini ? <Check /> : null}</i>
            <b>{t(`statuses.${s}`)}</b>
            {tahap[i] ? waktu(tahap[i], pendek) : <span aria-hidden>–</span>}
          </li>
        ))}
      </ol>

      <div className="iq">
        <div className="iq-isi">
          {balasan.map((b) => (
            <article key={b.id} className="lacak-pesan" data-balasan="">
              <header>
                <b>{namaDinas}</b>
                {waktu(b.createdAt)}
              </header>
              <p>{b.message}</p>
            </article>
          ))}
          {balasan.length === 0 && q.status !== "DONE" ? (
            <p className="lacak-tunggu">
              {diteruskan ? isi(t.raw("waitingReply"), { dinas: namaDinas }) : t("waitingAssign")}
            </p>
          ) : null}
          <article className="lacak-pesan">
            <header>
              <b>{q.name}</b>
              {waktu(q.createdAt)}
            </header>
            <p>{q.message}</p>
          </article>

          <section className="lacak-riwayat" aria-labelledby="riwayat">
            <h2 id="riwayat">{t("historyTitle")}</h2>
            <ol>
              {[...q.events].reverse().map((e) => (
                <li key={e.id}>
                  {waktu(e.createdAt)}
                  <span>
                    {e.type === "STATUS_CHANGED"
                      ? isi(t.raw("events.STATUS_CHANGED"), {
                          status: t(`statuses.${e.toStatus ?? q.status}`),
                        })
                      : t(`events.${e.type}`)}
                    {/* Balasan sudah tampil lengkap di atas. */}
                    {e.message && e.type !== "REPLIED" ? <small>{e.message}</small> : null}
                  </span>
                </li>
              ))}
            </ol>
            <p className="bantuan">{t("publicOnly")}</p>
          </section>

          <MintaHapus kode={q.trackingCode} email={email} />
        </div>

        <aside className="iq-samping" aria-label={t("summary")}>
          {peluang ? (
            <RingkasanPeluang
              judul={
                peluang.published ? (
                  <Link href={`/peluang/${peluang.slug}`}>{peluang.title}</Link>
                ) : (
                  peluang.title
                )
              }
              foto={peluang.image}
              alt={peluang.imageAlt}
              nilai={peluang.value}
            />
          ) : (
            <p className="iq-umum">{t("general")}</p>
          )}
          <dl className="iq-angka">
            <div>
              <dt>{t("sent")}</dt>
              <dd>{waktu(q.createdAt, tanggal)}</dd>
            </div>
            <div>
              <dt>{t("answeredIn")}</dt>
              <dd>
                {dibalas
                  ? hari
                    ? t("days", { n: hari })
                    : t("sameDay")
                  : q.status === "DONE"
                    ? t("closedNoReply")
                    : t("waiting")}
              </dd>
            </div>
          </dl>
          {dinas ? (
            <div className="iq-dinas">
              <b>{dinas.name}</b>
              <KontakDinas email={dinas.email} telepon={dinas.phone} />
            </div>
          ) : null}
          {q.status === "DONE" ? (
            <Link
              className="tombol"
              href={
                peluang?.published
                  ? { pathname: "/inquiry", query: { peluang: peluang.slug } }
                  : "/inquiry"
              }
            >
              {t("ask")}
            </Link>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
