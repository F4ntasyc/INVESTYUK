"use client";

import { ChevronDown, List, Map as MapIcon, SlidersHorizontal, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { SectorIcon } from "@/components/site/sector-icon";
import { Link } from "@/i18n/navigation";
import {
  isiNilai,
  keParameter,
  MODAL,
  pilih,
  pilihModal,
  URUTAN,
  urutanAwal,
  type Kueri,
  type Terdeteksi,
  type Urutan,
} from "@/lib/peluang/kueri";
import type { JumlahPilihan } from "@/lib/peluang/saring";
import { useKueri } from "./pakai-kueri";

type Props = {
  kueri: Kueri;
  /** Filter yang dibaca dari kalimat; ikut tercentang, dan bila dilepas masuk "abaikan". */
  terdeteksi: Terdeteksi;
  sektor: { slug: string; nama: string; ikon: string | null }[];
  wilayah: { nama: string; kecamatan: { slug: string; nama: string }[] }[];
  kelompok: { id: number; nama: string }[];
  jumlah: JumlahPilihan;
  /** Alamat halaman untuk pengiriman tanpa JavaScript. */
  alamat: string;
  /** "Tampilkan 37 peluang"; menutup panel di HP. */
  teksTampilkan: string;
};

const angka = (teks: string) => {
  const n = teks.trim() === "" ? NaN : Number(teks);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

function Pilihan({
  jenis,
  nama,
  nilai,
  nyala,
  jumlah,
  onUbah,
  children,
}: {
  jenis: "checkbox" | "radio";
  nama: string;
  nilai: string;
  nyala: boolean;
  jumlah?: number;
  onUbah: (nyala: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="pilihan-filter" data-nol={jumlah === 0 ? "" : undefined}>
      <input
        type={jenis}
        name={nama}
        value={nilai}
        checked={nyala}
        onChange={(e) => onUbah(e.target.checked)}
      />
      {children}
      {jumlah === undefined ? null : <b>{jumlah}</b>}
    </label>
  );
}

/**
 * Batang filter yang menempel. Dengan JavaScript tiap pilihan langsung diterapkan; tanpa
 * JavaScript ini form GET biasa dengan tombol Terapkan (lihat "scripting: none" di CSS).
 */
export function BatangFilter({
  kueri: dariAlamat,
  terdeteksi,
  sektor,
  wilayah,
  kelompok,
  jumlah,
  alamat,
  teksTampilkan,
}: Props) {
  const t = useTranslations("jelajah.peluang");
  const { kueri, memuat, pindah } = useKueri(dariAlamat);
  const [terbuka, setTerbuka] = useState<string | null>(null);
  const [panel, setPanel] = useState(false);
  const batangRef = useRef<HTMLFormElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const tombolPanelRef = useRef<HTMLButtonElement>(null);

  // Bacaan kalimat yang belum diabaikan.
  const baca = (kunci: string) => !kueri.abaikan.includes(kunci);
  const aktif = (grup: "sektor" | "kecamatan", slug: string) =>
    kueri[grup].includes(slug) || (terdeteksi[grup].includes(slug) && baca(`${grup}:${slug}`));
  const min = kueri.min ?? (baca("min") ? terdeteksi.min : undefined);
  const maks = kueri.maks ?? (baca("maks") ? terdeteksi.maks : undefined);

  // Isian angka mengikuti alamat halaman, kecuali yang sedang diketik.
  const kunciIsian = `${min ?? ""}|${maks ?? ""}`;
  const [isian, setIsian] = useState({ kunci: kunciIsian, min: `${min ?? ""}`, maks: `${maks ?? ""}` });
  if (isian.kunci !== kunciIsian)
    setIsian({ kunci: kunciIsian, min: `${min ?? ""}`, maks: `${maks ?? ""}` });
  const terapkanNilai = () => {
    const [a, b] = [angka(isian.min), angka(isian.maks)];
    if (a !== min || b !== maks) pindah(isiNilai(kueri, a, b, terdeteksi));
  };

  const dipakai = {
    sektor: sektor.filter((s) => aktif("sektor", s.slug)).length,
    kecamatan: wilayah.flatMap((w) => w.kecamatan).filter((k) => aktif("kecamatan", k.slug)).length,
    nilai: Number(Boolean(kueri.modal) || min !== undefined || maks !== undefined),
    kelompok: Number(kueri.kelompok !== undefined),
  };
  const semuaDipakai = Object.values(dipakai).reduce((a, b) => a + b, 0);

  useEffect(() => {
    if (!terbuka) return;
    const luar = (e: PointerEvent) => {
      if (!(e.target as Element).closest(`[data-grup="${terbuka}"]`)) setTerbuka(null);
    };
    document.addEventListener("pointerdown", luar);
    return () => document.removeEventListener("pointerdown", luar);
  }, [terbuka]);

  // Panel penuh di HP: halaman di belakangnya tidak ikut tergulir dan fokus tetap di dalam.
  useEffect(() => {
    if (!panel) return;
    const html = document.documentElement;
    const lebar = window.matchMedia("(width >= 900px)");
    const tutup = () => setPanel(false);
    const tombol = tombolPanelRef.current;
    html.dataset.terkunci = "";
    lebar.addEventListener("change", tutup);
    panelRef.current?.querySelector<HTMLElement>("button")?.focus();
    return () => {
      delete html.dataset.terkunci;
      lebar.removeEventListener("change", tutup);
      tombol?.focus({ preventScroll: true });
    };
  }, [panel]);

  const saatTombol = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      if (panel) setPanel(false);
      else if (terbuka) {
        batangRef.current?.querySelector<HTMLElement>(`[data-grup="${terbuka}"] button`)?.focus();
        setTerbuka(null);
      }
      return;
    }
    if (e.key !== "Tab" || !panel) return;
    const isi = [
      ...(panelRef.current?.querySelectorAll<HTMLElement>("button, input, a[href]") ?? []),
    ].filter((x) => x.offsetParent !== null);
    const ujung = e.shiftKey ? isi[0] : isi.at(-1);
    if (document.activeElement === ujung) {
      e.preventDefault();
      (e.shiftKey ? isi.at(-1) : isi[0])?.focus();
    }
  };

  const grup = (kunci: keyof typeof dipakai, judul: string, isi: React.ReactNode) => (
    <div
      className="grup-filter"
      data-grup={kunci}
      data-buka={terbuka === kunci ? "" : undefined}
      onBlur={(e) => {
        // Menekan label memindahkan fokus sebentar ke <main> yang memuat grup ini: bukan keluar.
        const ke = e.relatedTarget;
        if (!panel && ke && !e.currentTarget.contains(ke) && !ke.contains(e.currentTarget))
          setTerbuka(null);
      }}
    >
      <button
        type="button"
        className="tombol-filter"
        aria-expanded={terbuka === kunci}
        aria-controls={`filter-${kunci}`}
        data-dipakai={dipakai[kunci] ? "" : undefined}
        onClick={() => setTerbuka(terbuka === kunci ? null : kunci)}
      >
        {judul}
        {dipakai[kunci] ? <b>{dipakai[kunci]}</b> : null}
        <ChevronDown aria-hidden />
      </button>
      <fieldset id={`filter-${kunci}`} className="isi-filter" data-lenis-prevent="">
        <legend>{judul}</legend>
        {isi}
      </fieldset>
    </div>
  );

  return (
    <form
      ref={batangRef}
      action={alamat}
      method="get"
      className="batang-filter"
      data-memuat={memuat ? "" : undefined}
      data-panel={panel ? "" : undefined}
      onKeyDown={saatTombol}
      onSubmit={(e) => {
        e.preventDefault();
        terapkanNilai();
      }}
    >
      {kueri.q ? <input type="hidden" name="q" value={kueri.q} /> : null}
      {kueri.abaikan.map((k) => (
        <input key={k} type="hidden" name="abaikan" value={k} />
      ))}
      {kueri.persis ? <input type="hidden" name="persis" value="1" /> : null}
      {kueri.peta ? <input type="hidden" name="tampilan" value="peta" /> : null}

      <button
        ref={tombolPanelRef}
        type="button"
        className="tombol-filter buka-panel"
        aria-expanded={panel}
        aria-controls="panel-filter"
        data-dipakai={semuaDipakai ? "" : undefined}
        onClick={() => setPanel(true)}
      >
        <SlidersHorizontal aria-hidden />
        {t("filter")}
        {semuaDipakai ? <b>{semuaDipakai}</b> : null}
      </button>

      <div
        ref={panelRef}
        id="panel-filter"
        className="panel-filter"
        {...(panel ? { role: "dialog", "aria-modal": true, "aria-label": t("filter") } : {})}
      >
        <div className="panel-kepala">
          <p>{t("filter")}</p>
          <button type="button" aria-label={t("tutupFilter")} onClick={() => setPanel(false)}>
            <X aria-hidden />
          </button>
        </div>

        {grup(
          "sektor",
          t("sektor"),
          sektor.map((s) => (
            <Pilihan
              key={s.slug}
              jenis="checkbox"
              nama="sektor"
              nilai={s.slug}
              nyala={aktif("sektor", s.slug)}
              jumlah={jumlah.sektor[s.slug] ?? 0}
              onUbah={(nyala) => pindah(pilih(kueri, "sektor", s.slug, nyala, terdeteksi))}
            >
              <SectorIcon name={s.ikon} />
              <span>{s.nama}</span>
            </Pilihan>
          )),
        )}

        {grup(
          "kecamatan",
          t("kecamatan"),
          wilayah.map((w) => (
            <div key={w.nama} role="group" aria-label={w.nama}>
              <p className="filter-wilayah">{w.nama}</p>
              {w.kecamatan.map((k) => (
                <Pilihan
                  key={k.slug}
                  jenis="checkbox"
                  nama="kecamatan"
                  nilai={k.slug}
                  nyala={aktif("kecamatan", k.slug)}
                  jumlah={jumlah.kecamatan[k.slug] ?? 0}
                  onUbah={(nyala) => pindah(pilih(kueri, "kecamatan", k.slug, nyala, terdeteksi))}
                >
                  <span>{k.nama}</span>
                </Pilihan>
              ))}
            </div>
          )),
        )}

        {grup(
          "nilai",
          t("nilai"),
          <>
            <Pilihan
              jenis="radio"
              nama="modal"
              nilai=""
              nyala={!dipakai.nilai}
              onUbah={() => pindah(pilihModal(kueri, undefined, terdeteksi))}
            >
              <span>{t("semuaNilai")}</span>
            </Pilihan>
            {MODAL.map((m) => (
              <Pilihan
                key={m}
                jenis="radio"
                nama="modal"
                nilai={m}
                nyala={kueri.modal === m}
                jumlah={jumlah.modal[m]}
                onUbah={() => pindah(pilihModal(kueri, m, terdeteksi))}
              >
                <span>{t(m)}</span>
              </Pilihan>
            ))}
            <div className="filter-rentang">
              {(["min", "maks"] as const).map((sisi) => (
                <label key={sisi}>
                  {t(sisi === "min" ? "dari" : "sampai")}
                  <span>
                    <input
                      type="number"
                      name={sisi}
                      inputMode="decimal"
                      min={0}
                      step="any"
                      value={isian[sisi]}
                      placeholder={sisi === "min" ? "200" : "800000"}
                      onChange={(e) => setIsian({ ...isian, [sisi]: e.target.value })}
                      onBlur={(e) => {
                        // Berpindah antara kedua isian belum berarti selesai mengisi.
                        const ke = e.relatedTarget as HTMLInputElement | null;
                        if (ke?.name !== "min" && ke?.name !== "maks") terapkanNilai();
                      }}
                    />
                    <span aria-hidden="true">{t("juta")}</span>
                  </span>
                </label>
              ))}
            </div>
          </>,
        )}

        {grup(
          "kelompok",
          t("kelompok"),
          kelompok.length === 0 ? (
            <p className="filter-ket">{t("kelompokKosong")}</p>
          ) : (
            <>
              <p className="filter-ket">{t("kelompokKet")}</p>
              <Pilihan
                jenis="radio"
                nama="kelompok"
                nilai=""
                nyala={kueri.kelompok === undefined}
                onUbah={() => pindah({ ...kueri, kelompok: undefined })}
              >
                <span>{t("semuaKelompok")}</span>
              </Pilihan>
              {kelompok.map((k) => (
                <Pilihan
                  key={k.id}
                  jenis="radio"
                  nama="kelompok"
                  nilai={String(k.id)}
                  nyala={kueri.kelompok === k.id}
                  jumlah={jumlah.kelompok[k.id] ?? 0}
                  onUbah={() => pindah({ ...kueri, kelompok: k.id })}
                >
                  <span>{k.nama}</span>
                </Pilihan>
              ))}
            </>
          ),
        )}

        <div className="panel-kaki">
          <Link
            className="tombol tombol-putih"
            href={{ pathname: "/peluang", query: kueri.peta ? { tampilan: "peta" } : {} }}
            scroll={false}
            onClick={() => setPanel(false)}
          >
            {t("hapusSemua")}
          </Link>
          <button type="button" className="tombol" onClick={() => setPanel(false)}>
            {teksTampilkan}
          </button>
        </div>
      </div>

      <label className="urutkan">
        <span>{t("urutkan")}</span>
        <select
          name="urut"
          aria-label={t("urutkan")}
          value={kueri.urut ?? urutanAwal(kueri.q)}
          onChange={(e) => pindah({ ...kueri, urut: e.target.value as Urutan })}
        >
          {URUTAN.filter((u) => u !== "relevan" || kueri.q).map((u) => (
            <option key={u} value={u}>
              {t(`urut.${u}`)}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden />
      </label>

      <button type="submit" className="tombol tanpa-js">
        {t("terapkan")}
      </button>

      <nav className="segmen" aria-label={t("tampilan")}>
        {([false, true] as const).map((peta) => (
          <Link
            key={String(peta)}
            href={{ pathname: "/peluang", query: keParameter({ ...kueri, peta }) }}
            scroll={false}
            aria-current={kueri.peta === peta ? "true" : undefined}
          >
            {peta ? <MapIcon aria-hidden /> : <List aria-hidden />}
            {t(peta ? "peta" : "daftar")}
          </Link>
        ))}
      </nav>
    </form>
  );
}
