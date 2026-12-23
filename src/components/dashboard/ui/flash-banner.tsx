import { CheckCircle2, AlertCircle } from "lucide-react";

export function FlashBanner({
  tone,
  message,
}: {
  tone: "success" | "error";
  message: string;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`mb-5 flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium ${
        tone === "success"
          ? "bg-tint-green/60 text-icon-green"
          : "bg-tint-pink text-icon-pink"
      }`}
    >
      {tone === "success" ? (
        <CheckCircle2 aria-hidden className="size-4 shrink-0" />
      ) : (
        <AlertCircle aria-hidden className="size-4 shrink-0" />
      )}
      <span>{message}</span>
    </div>
  );
}
