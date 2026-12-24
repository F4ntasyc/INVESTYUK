"use client";

import { Plus, Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { cocokSemua, pecahTanda } from "@/lib/tanda";

export type ItemFaq = {
  id: number;
  tanya: string;
  jawab: string;
  tautan: { href: string; teks: string } | null;
};

function Tanda({ teks, cari }: { teks: string; cari: string }) {
  return pecahTanda(teks, cari).map((p, i) =>
    p.cocok ? <mark key={i}>{p.teks}</mark> : <span key={i}>{p.teks}</span>,
  );
}

/** Semua pertanyaan dengan pencarian. Tanpa JavaScript, <details>-nya tetap bisa dibuka. */
export function DaftarFaq({ items, kepala }: { items: ItemFaq[]; kepala: React.ReactNode }) {
  const t = useTranslations("content.faq");
  const [cari, setCari] = useState("");
  const [terbuka, setTerbuka] = useState<ReadonlySet<number>>(
    () => new Set(items.slice(0, 1).map((i) => i.id)),
  );
  const isian = useRef<HTMLInputElement>(null);

  const saring = (q: string) => items.filter((i) => cocokSemua(`${i.tanya}\n${i.jawab}`, q));
  const hasil = saring(cari);

  const ganti = (q: string) => {
    setCari(q);
    const cocok = saring(q);
    if (cocok.length === 1) setTerbuka(new Set([cocok[0].id]));
  };

  return (
    <div className="faq">
      <div className="faq-kepala">
        {kepala}
        <div className="faq-cari perlu-js">
          <Search aria-hidden />
          <input
            ref={isian}
            type="search"
            value={cari}
            maxLength={100}
            autoComplete="off"
            aria-label={t("searchLabel")}
            placeholder={t("searchPlaceholder")}
            onChange={(e) => ganti(e.target.value)}
          />
          {cari ? (
            <button
              type="button"
              aria-label={t("clear")}
              onClick={() => {
                ganti("");
                isian.current?.focus();
              }}
            >
              <X aria-hidden />
            </button>
          ) : null}
        </div>
        <p role="status" className="bantuan">
          {t("count", { n: hasil.length })}
        </p>
      </div>

      {hasil.length > 0 ? (
        <div className="tanya">
          <div>
            {hasil.map((i) => (
              <details
                key={i.id}
                open={terbuka.has(i.id)}
                onToggle={(e) => {
                  const buka = e.currentTarget.open;
                  if (buka === terbuka.has(i.id)) return;
                  const baru = new Set(terbuka);
                  if (buka) baru.add(i.id);
                  else baru.delete(i.id);
                  setTerbuka(baru);
                }}
              >
                <summary>
                  <span>
                    <Tanda teks={i.tanya} cari={cari} />
                  </span>
                  <Plus aria-hidden />
                </summary>
                <div>
                  <p>
                    <Tanda teks={i.jawab} cari={cari} />
                  </p>
                  {i.tautan ? (
                    <Link className="tautan" href={i.tautan.href}>
                      {i.tautan.teks}
                    </Link>
                  ) : null}
                </div>
              </details>
            ))}
          </div>
        </div>
      ) : (
        <div className="faq-kosong">
          <h2>{t("emptyTitle")}</h2>
          <p>{t("empty")}</p>
          <Link className="tombol" href="/inquiry">
            {t("ctaButton")}
          </Link>
        </div>
      )}
    </div>
  );
}
