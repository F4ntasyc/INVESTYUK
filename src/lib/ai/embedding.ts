import { resolve } from "node:path";

export const EMBEDDING_MODEL = "Xenova/multilingual-e5-small";
export const EMBEDDING_DIMENSIONS = 384;

async function loadExtractor() {
  const { env, pipeline } = await import("@huggingface/transformers");
  env.cacheDir = resolve(process.cwd(), ".cache/embeddings");
  return pipeline("feature-extraction", EMBEDDING_MODEL, { dtype: "q8" });
}

let extractorPromise: ReturnType<typeof loadExtractor> | undefined;

export async function embedText(text: string, kind: "query" | "passage"): Promise<number[]> {
  if (!extractorPromise) {
    extractorPromise = loadExtractor().catch((error: unknown) => {
      extractorPromise = undefined;
      throw error;
    });
  }
  const extractor = await extractorPromise;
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
