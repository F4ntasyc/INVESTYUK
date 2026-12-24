"use client";

import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { PANJANG_MIN, type HasilCari } from "@/lib/beranda/cari";

const JEDA_MS = 200;

/** `q` = kueri yang menghasilkan `data` (bisa tertinggal dari isi kolom selama memuat). */
export type HasilLangsungState = { q: string; data: HasilCari } | null;

/**
 * Pencarian saat mengetik. Tiap panggilan `cari` membatalkan yang sebelumnya, jadi
 * hasil lama tidak pernah menimpa yang baru. Bila gagal, hasil dikosongkan dan kolom
 * cari tetap bekerja sebagai form GET biasa.
 */
export function useCariLangsung(jumlah = 3) {
  const locale = useLocale();
  const [hasil, setHasil] = useState<HasilLangsungState>(null);
  const batalkan = useRef<() => void>(() => {});

  const cari = useCallback(
    (teks: string, jeda = JEDA_MS) => {
      batalkan.current();
      const q = teks.trim();
      if (q.length < PANJANG_MIN) {
        setHasil(null);
        return;
      }
      const pembatal = new AbortController();
      const jam = setTimeout(async () => {
        let baru: HasilLangsungState = null;
        try {
          const res = await fetch(`/api/cari?${new URLSearchParams({ q, locale, jumlah: String(jumlah) })}`, {
            signal: pembatal.signal,
          });
          if (res.ok) baru = { q, data: (await res.json()) as HasilCari };
        } catch {
          // Jaringan putus atau dibatalkan.
        }
        if (!pembatal.signal.aborted) setHasil(baru);
      }, jeda);
      batalkan.current = () => {
        clearTimeout(jam);
        pembatal.abort();
      };
    },
    [locale, jumlah],
  );

  const bersih = useCallback(() => {
    batalkan.current();
    setHasil(null);
  }, []);

  useEffect(() => () => batalkan.current(), []);

  return { hasil, cari, bersih };
}

/** Daftar hasil di bawah kolom cari; dipakai hero dan navbar. */
export function HasilLangsung({
  hasil,
  buka,
  onPilih,
}: {
  hasil: HasilLangsungState;
  buka: boolean;
  onPilih?: () => void;
}) {
  const t = useTranslations("beranda.hasil");
  const data = buka ? hasil?.data : undefined;

  return (
    <>
      {/* Selalu ada di halaman supaya perubahan jumlahnya diumumkan. */}
      <p role="status" className="sr-only">
        {data ? t("jumlah", { n: data.total }) : ""}
      </p>
      {hasil && data ? (
        <div className="cari-hasil">
          <div className="cari-chip">
            {data.chip.map((c) => (
              <span key={c.key}>{c.label}</span>
            ))}
            <small aria-hidden>{t("jumlah", { n: data.total })}</small>
          </div>
          {data.koreksi ? (
            <p className="cari-catatan">
              {t("koreksi", { ke: data.koreksi.ke, dari: data.koreksi.dari })}
            </p>
          ) : null}
          {data.dilonggarkan && data.total > 0 ? (
            <p className="cari-catatan">{t("longgar")}</p>
          ) : null}
          {data.total > 0 ? (
            <>
              <ul data-lenis-prevent>
                {data.hasil.map((o) => (
                  <li key={o.slug}>
                    <Link href={`/peluang/${o.slug}`} onClick={onPilih}>
                      <span>
                        {o.judul}
                        <small>{o.kecamatan}</small>
                      </span>
                      <b>{o.nilai}</b>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                href={{ pathname: "/peluang", query: { q: hasil.q } }}
                prefetch={false}
                className="cari-semua"
                onClick={onPilih}
              >
                {t("semua", { n: data.total })}
              </Link>
            </>
          ) : (
            <p className="cari-catatan">{t("kosong")}</p>
          )}
        </div>
      ) : null}
    </>
  );
}
