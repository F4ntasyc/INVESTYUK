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
