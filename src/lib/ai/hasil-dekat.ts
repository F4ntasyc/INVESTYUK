// "Hasil dekat" (FR-AI-03, FR-AI-04): peluang yang maknanya mirip, sebagai tambahan pencarian kata.
import { embedText, semanticNyala } from "./embedding";
import { currentEmbedding } from "./opportunity-embeddings";
import { filterSemanticMatches, rankSemantic } from "./semantic-search";

/** Hasil kata sebanyak ini sudah cukup; model tidak dipanggil. */
export const CUKUP_HASIL_KATA = 3;
export const MAKS_HASIL_DEKAT = 6;
/** Satu permintaan tidak menunggu lebih lama dari ini; pemuatan model tetap berlanjut. */
export const TUNGGU_MS = 1500;

type Calon = { id: number } & Parameters<typeof currentEmbedding>[0];

/**
 * Null bila kemiripan makna tidak bisa dipakai: dimatikan, belum ada embedding, model gagal, atau
 * terlalu lama. Tidak pernah melempar (FR-AI-06).
 */
export async function cariDekat<T extends Calon>(
  teks: string,
  muatCalon: () => Promise<T[]>,
): Promise<{ item: T; score: number }[] | null> {
  if (!semanticNyala()) return null;

  const kerja = async () => {
    const calon = (await muatCalon()).flatMap((item) => {
      const vector = currentEmbedding(item);
      return vector ? [{ item, vector }] : [];
    });
    if (calon.length === 0) return null;
    const ranked = rankSemantic(await embedText(teks, "query"), calon);
    return filterSemanticMatches(ranked).slice(0, MAKS_HASIL_DEKAT);
  };

  let jam: ReturnType<typeof setTimeout> | undefined;
  const batas = new Promise<null>((selesai) => {
    jam = setTimeout(() => {
      console.warn(`[semantic] Lebih dari ${TUNGGU_MS} ms, memakai hasil kata saja.`);
      selesai(null);
    }, TUNGGU_MS);
  });
  try {
    return await Promise.race([kerja(), batas]);
  } catch (error) {
    console.warn(
      "[semantic] Tidak tersedia, memakai hasil kata saja:",
      error instanceof Error ? error.message : error,
    );
    return null;
  } finally {
    clearTimeout(jam);
  }
}
