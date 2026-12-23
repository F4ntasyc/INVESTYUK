"use client";

import { bacaGerak, setGerak } from "./gerak";

/** Kedua label dirender; CSS memilih satu lewat data-gerak di <html> (tanpa kedip saat hidrasi). */
export function TombolGerak({ matikan, nyalakan }: { matikan: string; nyalakan: string }) {
  return (
    <button
      type="button"
      className="kaki-gerak"
      onClick={() => setGerak(bacaGerak() === "mati" ? "nyala" : "mati")}
    >
      <span data-saat="nyala">{matikan}</span>
      <span data-saat="mati">{nyalakan}</span>
    </button>
  );
}
