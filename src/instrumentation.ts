/** Dipanggil sekali saat server menyala. Model dipanaskan di belakang, tidak ditunggu. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NEXT_PHASE !== "phase-production-build") {
    const { panaskanModel } = await import("@/lib/ai/embedding");
    void panaskanModel();
  }
}
