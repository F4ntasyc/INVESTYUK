"use client";

import { Check, CircleAlert, CircleHelp, Send } from "lucide-react";
import Script from "next/script";
import { useLocale, useTranslations } from "next-intl";
import {
  startTransition,
  useActionState,
  useEffect,
  useEffectEvent,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";
import { BarisCalon, KotakCari, type Calon } from "@/components/site/kotak-cari";
import { Link, useRouter } from "@/i18n/navigation";
import { submitInquiryAction, type InquiryFormState } from "@/lib/actions/inquiry";
import {
  KOLOM,
  kolomSah,
  kolomSalah,
  panjangPesan,
  PESAN_MAKS,
  punyaTopik,
  ubahTopik,
  type Kolom as NamaKolom,
} from "@/lib/inquiry/periksa";
import { bacaIsian, hapusIsian, KOLOM_ISIAN, simpanIsian } from "@/lib/inquiry/simpanan-isian";
import { isi } from "@/lib/teks";
import { Kolom, PesanSalah } from "./kolom";
import { Terkirim } from "./terkirim";

const ID: Record<NamaKolom, string> = {
  message: "inq-message",
  name: "inq-name",
  email: "inq-email",
  phone: "inq-phone",
  organization: "inq-org",
  consent: "inq-consent",
};

const TOPIK = ["lahan", "izin", "kerjaSama", "kunjungan", "data"] as const;

const nilaiKolom = (el: HTMLInputElement | HTMLTextAreaElement) =>
  el instanceof HTMLInputElement && el.type === "checkbox" ? (el.checked ? "on" : "") : el.value;

type Props = {
  aksi: string;
  terpilih: Calon | null;
  awal: Calon[];
  nama: string;
  email: string;
  /** Waktu server saat halaman dibuat, untuk jeda waktu anti-spam. */
  dibuat: number;
  turnstileSiteKey?: string;
  samping: React.ReactNode;
};

/** Form inquiry; setelah terkirim seluruh halamannya diganti layar kode tracking. */
export function PanggungInquiry({
  aksi,
  terpilih,
  awal,
  nama,
  email,
  dibuat,
  turnstileSiteKey,
  samping,
}: Props) {
  const t = useTranslations("inquiry");
  const locale = useLocale();
  const router = useRouter();
  const [state, kirim, mengirim] = useActionState<InquiryFormState, FormData>(
    submitInquiryAction,
    { status: "idle" },
  );
  const [memuat, mulai] = useTransition();
  const [peluang, setPeluang] = useOptimistic(terpilih);
  // Memilih peluang memuat ulang data halaman; waktu mulai mengisi tidak ikut mundur.
  const [renderedAt] = useState(dibuat);

  const gagal = state.status === "error" ? state : null;
  const [salah, setSalah] = useState<readonly NamaKolom[]>(() =>
    KOLOM.filter((k) => gagal?.fieldErrors?.[k]),
  );
  const [pesan, setPesan] = useState(gagal?.values?.message ?? "");
  const [dikirim, setDikirim] = useState(false);
  const [stateLama, setStateLama] = useState(state);
  if (state !== stateLama) {
    setStateLama(state);
    setSalah(KOLOM.filter((k) => gagal?.fieldErrors?.[k]));
  }

  const form = useRef<HTMLFormElement>(null);
  const kotakGagal = useRef<HTMLDivElement>(null);
  const isianPesan = useRef<HTMLTextAreaElement>(null);
  const menekan = useRef(false);

  const fokusKe = (k: NamaKolom) => form.current?.querySelector<HTMLElement>(`#${ID[k]}`)?.focus();

  const simpan = (slug = peluang?.slug ?? "none") => {
    if (form.current) simpanIsian(new FormData(form.current), slug);
  };

  /** `slug` diisi sendiri hanya saat peluangnya tidak ada di daftar `awal`. */
  const pilih = (calon: Calon | null, slug = calon?.slug) => {
    simpan(slug ?? "none");
    mulai(() => {
      setPeluang(calon);
      router.replace(
        slug ? { pathname: "/inquiry", query: { peluang: slug } } : "/inquiry",
        { scroll: false },
      );
    });
  };

  const pulihkan = useEffectEvent(() => {
    if (!form.current) return;
    // Isian yang dikembalikan server menang atas simpanan.
    const lama = gagal ? null : bacaIsian();
    let berubah = Boolean(lama ?? gagal);
    const keliru: NamaKolom[] = [];
    for (const k of KOLOM_ISIAN) {
      const el = form.current.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${ID[k]}`);
      const nilai = lama?.[k];
      if (!el) continue;
      // Teks yang diketik sebelum JavaScript siap, atau yang dikembalikan browser.
      if (el.value !== el.defaultValue) berubah = true;
      else if (nilai) {
        el.value = nilai;
        if (!kolomSah(k, nilai)) keliru.push(k);
      }
    }
    setPesan(isianPesan.current?.value ?? "");
    if (keliru.length) setSalah(keliru);
    // Peluang di alamat halaman menang atas pilihan yang tersimpan.
    const slug = lama?.opportunitySlug ?? "none";
    if (!terpilih && slug !== "none") pilih(awal.find((c) => c.slug === slug) ?? null, slug);
    else if (berubah) simpan();
  });

  useEffect(() => pulihkan(), []);

  useEffect(() => {
    if (state.status === "ok") hapusIsian();
    if (state.status !== "error") return;
    const pertama = KOLOM.find((k) => state.fieldErrors?.[k]);
    if (pertama) document.getElementById(ID[pertama])?.focus();
    else kotakGagal.current?.focus();
  }, [state]);

  if (state.status === "ok") {
    return (
      <Terkirim
        kode={state.trackingCode}
        email={state.email}
        emailTerkirim={state.mailSent}
        ulang={aksi}
      />
    );
  }

  const tandai = (k: NamaKolom, nilai: string, tampilkan: boolean) => {
    const sah = kolomSah(k, nilai);
    if (sah ? salah.includes(k) : tampilkan && !salah.includes(k))
      setSalah(sah ? salah.filter((s) => s !== k) : KOLOM.filter((s) => s === k || salah.includes(s)));
  };
  const kolomDari = (e: React.SyntheticEvent) => {
    const el = e.target;
    if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) return null;
    const kolom = KOLOM.find((k) => k === el.name);
    return kolom ? { kolom, nilai: nilaiKolom(el) } : null;
  };

  const teksSalah = (k: NamaKolom) => (salah.includes(k) ? t(`errors.${k}`) : null);

  const panjang = panjangPesan(pesan);
  const nilaiLama = gagal?.values;

  const umum = (
    <>
      <span className="pemilih-foto">
        <CircleHelp aria-hidden />
      </span>
      <span>
        <b>{t("general")}</b>
        <small>{t("generalNote")}</small>
      </span>
    </>
  );

  return (
    <div className="iq">
      <div className="iq-isi">
        <h1>{t("title")}</h1>
        <p className="pengantar">{t("intro")}</p>

        <form
          ref={form}
          className="iq-form"
          action={kirim}
          noValidate
          aria-busy={mengirim}
          onSubmit={(e) => {
            // Tanpa JavaScript form ini dikirim lewat `action`. Di sini isiannya dipertahankan:
            // React mengosongkan form setiap selesai menjalankan `action`.
            e.preventDefault();
            if (mengirim) return;
            const data = new FormData(e.currentTarget);
            const daftar = kolomSalah(data);
            setSalah(daftar);
            setDikirim(true);
            if (daftar.length) fokusKe(daftar[0]);
            else startTransition(() => kirim(data));
          }}
          onChange={(e) => {
            const k = kolomDari(e);
            if (!k) return;
            if (k.kolom === "message") setPesan(k.nilai);
            tandai(k.kolom, k.nilai, false);
            simpan();
          }}
          onPointerDown={(e) => {
            menekan.current = Boolean((e.target as Element).closest("button, a, label"));
          }}
          onPointerUp={() => {
            menekan.current = false;
          }}
          onPointerCancel={() => {
            menekan.current = false;
          }}
          onBlur={(e) => {
            // Saat sebuah tombol sedang ditekan, pesan baru akan menggesernya dari bawah jari.
            if (menekan.current || !document.hasFocus()) return;
            const k = kolomDari(e);
            if (k) tandai(k.kolom, k.nilai, true);
          }}
        >
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="renderedAt" value={renderedAt} />
          <input type="hidden" name="opportunitySlug" value={peluang?.slug ?? "none"} />
          {/* Honeypot anti-spam */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="inq-website">Website</label>
            <input id="inq-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
          </div>

          {dikirim || gagal ? (
            salah.length > 0 ? (
              <div className="gagal" role="alert">
                <CircleAlert aria-hidden />
                <p>
                  {t("errorSummary")}{" "}
                  {salah.map((k, i) => (
                    <span key={k}>
                      {i > 0 ? ", " : null}
                      <a href={`#${ID[k]}`}>{t(`fields.${k}`)}</a>
                    </span>
                  ))}
                </p>
              </div>
            ) : gagal && gagal.code !== "validation" && !mengirim ? (
              <div ref={kotakGagal} className="gagal" role="alert" tabIndex={-1}>
                <CircleAlert aria-hidden />
                <p>
                  {gagal.code === "rateLimited"
                    ? isi(t.raw("errors.rateLimited"), {
                        minutes: Math.max(1, Math.ceil((gagal.retryAfterSec ?? 60) / 60)),
                      })
                    : t(`errors.${gagal.code}`)}
                </p>
              </div>
            ) : null
          ) : null}

          <section aria-labelledby="inq-peluang">
            <h2 id="inq-peluang">{t("selectedLabel")}</h2>
            <PilihPeluang
              awal={awal}
              peluang={peluang}
              umum={umum}
              onPilih={pilih}
            />
          </section>

          <section>
            <h2>
              <label htmlFor="inq-message">{t("message")}</label>
            </h2>
            <p className="bantuan perlu-js">{t("topicHint")}</p>
            <div className="iq-topik perlu-js">
              {TOPIK.map((kunci) => {
                const text = t(`topics.${kunci}.text`);
                const ada = punyaTopik(pesan, text);
                return (
                  <button
                    key={kunci}
                    type="button"
                    aria-pressed={ada}
                    disabled={!ada && panjangPesan(ubahTopik(pesan, text)) > PESAN_MAKS}
                    onClick={() => {
                      const el = isianPesan.current;
                      if (!el) return;
                      el.value = ubahTopik(el.value, text);
                      setPesan(el.value);
                      tandai("message", el.value, false);
                      simpan();
                    }}
                  >
                    {t(`topics.${kunci}.label`)}
                  </button>
                );
              })}
            </div>
            <div className="kolom">
              <textarea
                ref={isianPesan}
                id="inq-message"
                name="message"
                rows={5}
                maxLength={PESAN_MAKS}
                required
                defaultValue={nilaiLama?.message ?? ""}
                placeholder={t("messagePlaceholder")}
                aria-invalid={salah.includes("message") ? true : undefined}
                aria-describedby={
                  salah.includes("message") ? "inq-message-err inq-message-n" : "inq-message-n"
                }
              />
              <div className="iq-hitung">
                {teksSalah("message") ? (
                  <PesanSalah id="inq-message-err">{teksSalah("message")}</PesanSalah>
                ) : null}
                <p id="inq-message-n" className="bantuan">
                  {isi(t.raw("count"), {
                    n: panjang.toLocaleString(locale),
                    maks: PESAN_MAKS.toLocaleString(locale),
                  })}
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2>{t("details")}</h2>
            <div className="iq-data">
              <Kolom
                id="inq-name"
                name="name"
                label={t("name")}
                autoComplete="name"
                required
                maxLength={120}
                defaultValue={nilaiLama?.name ?? nama}
                salah={teksSalah("name")}
              />
              <Kolom
                id="inq-email"
                name="email"
                type="email"
                label={t("email")}
                autoComplete="email"
                required
                maxLength={190}
                defaultValue={nilaiLama?.email ?? email}
                bantuan={t("emailHint")}
                salah={teksSalah("email")}
              />
              <Kolom
                id="inq-phone"
                name="phone"
                type="tel"
                label={t("phone")}
                opsional={t("optional")}
                autoComplete="tel"
                maxLength={30}
                defaultValue={nilaiLama?.phone ?? ""}
                salah={teksSalah("phone")}
              />
              <Kolom
                id="inq-org"
                name="organization"
                label={t("organization")}
                opsional={t("optional")}
                autoComplete="organization"
                maxLength={150}
                defaultValue={nilaiLama?.organization ?? ""}
                salah={teksSalah("organization")}
              />
            </div>
          </section>

          <div className="iq-setuju">
            <label>
              <input
                id="inq-consent"
                type="checkbox"
                name="consent"
                required
                // Mencegah browser mencentangnya kembali saat halaman dimuat ulang.
                autoComplete="off"
                aria-invalid={salah.includes("consent") ? true : undefined}
                aria-describedby={salah.includes("consent") ? "inq-consent-err" : undefined}
              />
              <span>
                {t("consentPrefix")}{" "}
                <Link href="/kebijakan-privasi" target="_blank" rel="noopener">
                  {t("consentLink")} {t("consentNewTab")}
                </Link>
                .
              </span>
            </label>
            {teksSalah("consent") ? (
              <PesanSalah id="inq-consent-err">{teksSalah("consent")}</PesanSalah>
            ) : null}
          </div>

          {turnstileSiteKey ? (
            <>
              <Script
                src="https://challenges.cloudflare.com/turnstile/v0/api.js"
                strategy="lazyOnload"
              />
              <div className="cf-turnstile" data-sitekey={turnstileSiteKey} />
            </>
          ) : null}

          <div className="iq-kirim">
            <button type="submit" className="tombol" aria-disabled={mengirim}>
              {mengirim ? <Send aria-hidden data-terbang="" /> : <Send aria-hidden />}
              {mengirim ? t("pending") : t("submit")}
            </button>
            <p className="bantuan">{t("disclaimer")}</p>
          </div>
        </form>
      </div>
      <aside className="iq-samping" aria-label={t("summary")} data-memuat={memuat ? "" : undefined}>
        {samping}
      </aside>
    </div>
  );
}

/** Peluang yang dipilih, dan kotak pencarian untuk menggantinya. */
function PilihPeluang({
  awal,
  peluang,
  umum,
  onPilih,
}: {
  awal: Calon[];
  peluang: Calon | null;
  umum: React.ReactNode;
  onPilih: (calon: Calon | null) => void;
}) {
  const t = useTranslations("inquiry");
  const [buka, setBuka] = useState(false);
  const tombol = useRef<HTMLButtonElement>(null);

  const tutup = () => {
    setBuka(false);
    tombol.current?.focus();
  };
  const pilih = (calon: Calon | null) => {
    tutup();
    onPilih(calon);
  };

  return (
    <>
      <div className="iq-pilihan">
        {peluang ? <BarisCalon calon={peluang} /> : umum}
        <button
          ref={tombol}
          type="button"
          className="tautan perlu-js"
          aria-expanded={buka}
          onClick={() => setBuka(!buka)}
        >
          {buka ? t("close") : peluang ? t("change") : t("choose")}
        </button>
      </div>
      {buka ? (
        <KotakCari
          label={t("choose")}
          awal={awal}
          onTutup={tutup}
          depan={
            <button type="button" aria-pressed={!peluang} onClick={() => pilih(null)}>
              {umum}
            </button>
          }
          bungkus={(o, isi) => (
            <button type="button" aria-pressed={o.id === peluang?.id} onClick={() => pilih(o)}>
              {isi}
              {o.id === peluang?.id ? <Check aria-hidden /> : null}
            </button>
          )}
        />
      ) : null}
    </>
  );
}
