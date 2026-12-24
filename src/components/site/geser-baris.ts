import { bacaGerak } from "./gerak";

/** Letak tiap anak yang punya data-id, relatif terhadap daftarnya. */
export type Posisi = Map<string, { x: number; y: number }>;

export function catatPosisi(daftar: HTMLElement | null): Posisi {
  const posisi: Posisi = new Map();
  for (const el of daftar?.children ?? []) {
    if (el instanceof HTMLElement && el.dataset.id)
      posisi.set(el.dataset.id, { x: el.offsetLeft, y: el.offsetTop });
  }
  return posisi;
}

/** Geser baris yang pindah peringkat dari tempat lamanya (teknik FLIP); balikannya letak kini. */
export function geserBaris(daftar: HTMLElement | null, lama: Posisi): Posisi {
  const kini = catatPosisi(daftar);
  if (bacaGerak() === "mati") return kini;
  for (const el of daftar?.children ?? []) {
    const p = el instanceof HTMLElement && el.dataset.id && kini.get(el.dataset.id);
    if (!p) continue;
    const dulu = lama.get(el.dataset.id!);
    if (!dulu) {
      el.animate([{ opacity: 0, transform: "scale(.9)" }, { opacity: 1, transform: "none" }], {
        duration: 420,
        easing: "ease-out",
      });
    } else if (dulu.x !== p.x || dulu.y !== p.y) {
      el.animate(
        [
          { transform: `translate(${dulu.x - p.x}px, ${dulu.y - p.y}px)` },
          { transform: "none" },
        ],
        { duration: 620, easing: "cubic-bezier(.2,.8,.2,1)" },
      );
    }
  }
  return kini;
}
