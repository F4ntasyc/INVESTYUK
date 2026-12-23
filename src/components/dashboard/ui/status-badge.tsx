import { cn } from "cn";

const STYLES: Record<string, string> = {
  PUBLISHED: "bg-tint-green text-icon-green",
  DRAFT: "bg-tint-orange text-icon-orange",
  ARCHIVED: "bg-section text-text-2",
  NEW: "bg-tint-blue text-icon-blue",
  IN_PROGRESS: "bg-tint-purple text-icon-purple",
  REPLIED: "bg-tint-teal text-icon-teal",
  DONE: "bg-tint-green text-icon-green",
  PENDING: "bg-tint-orange text-icon-orange",
  REJECTED: "bg-tint-pink text-icon-pink",
  ADMIN: "bg-navy text-white",
  DINAS: "bg-tint-indigo text-icon-indigo",
  INVESTOR: "bg-section text-navy",
};

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: string;
  label: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        STYLES[status] ?? "bg-section text-navy",
        className,
      )}
    >
      {label}
    </span>
  );
}
