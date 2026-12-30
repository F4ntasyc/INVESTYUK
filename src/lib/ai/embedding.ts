import { resolve } from "node:path";

export const EMBEDDING_MODEL = "Xenova/multilingual-e5-small";
export const EMBEDDING_DIMENSIONS = 384;

/** Setelah gagal dimuat, model baru dicoba lagi sesudah jeda ini. */
const JEDA_COBA_LAGI_MS = 60_000;

/** SEMANTIC_SEARCH=off mematikan model di server web; bawaannya nyala. */
export const semanticNyala = () => process.env.SEMANTIC_SEARCH?.trim().toLowerCase() !== "off";

async function loadExtractor() {
  const { env, pipeline } = await import("@huggingface/transformers");
  env.cacheDir = resolve(/* turbopackIgnore: true */ process.cwd(), ".cache/embeddings");
  return pipeline("feature-extraction", EMBEDDING_MODEL, { dtype: "q8" });
}

// Disimpan di globalThis: instrumentation dan halaman dibundel terpisah, tetapi modelnya satu.
const simpanan = globalThis as unknown as {
  modelEmbedding?: ReturnType<typeof loadExtractor>;
};

/** Memuat model tanpa menunggu permintaan pertama. Tidak pernah melempar. */
export async function panaskanModel(): Promise<void> {
  if (!semanticNyala()) return;
  const mulai = performance.now();
  try {
    await embedText("pemanasan", "query");
    console.log(`[embedding] Model siap dalam ${Math.round(performance.now() - mulai)} ms.`);
  } catch (error) {
    console.warn(
      "[embedding] Model belum bisa dimuat; pencarian memakai kata kunci:",
      error instanceof Error ? error.message : error,
    );
  }
}

/** Kueri terakhir yang sudah dihitung; hanya di memori. */
const MAKS_KUERI = 300;
const kueriTerhitung = new Map<string, Promise<number[]>>();

/** Kueri yang sama tidak dihitung dua kali, termasuk yang datang bersamaan. */
export function embedKueri(text: string): Promise<number[]> {
  const ada = kueriTerhitung.get(text);
  const hasil = ada ?? embedText(text, "query");
  kueriTerhitung.delete(text); // dipasang ulang di urutan terakhir: yang terlama dibuang dulu
  kueriTerhitung.set(text, hasil);
  if (!ada) {
    hasil.catch(() => kueriTerhitung.delete(text));
    if (kueriTerhitung.size > MAKS_KUERI) {
      kueriTerhitung.delete(kueriTerhitung.keys().next().value!);
    }
  }
  return hasil;
}

export async function embedText(text: string, kind: "query" | "passage"): Promise<number[]> {
  simpanan.modelEmbedding ??= loadExtractor().catch((error: unknown) => {
    setTimeout(() => {
      simpanan.modelEmbedding = undefined;
    }, JEDA_COBA_LAGI_MS).unref();
    throw error;
  });
  const extractor = await simpanan.modelEmbedding;
  const output = await extractor(`${kind}: ${text}`, {
    pooling: "mean",
    normalize: true,
  });
  const vector = Array.from(output.data as Float32Array);
  if (vector.length !== EMBEDDING_DIMENSIONS || !vector.every(Number.isFinite)) {
    throw new Error("Model menghasilkan embedding yang tidak valid.");
  }
  return vector;
}
