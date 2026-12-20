"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

/** Tombol konfirmasi dua-klik sederhana dan aksesibel tanpa modal berat. */
export function ConfirmButton({
  label,
  confirmLabel,
  cancelLabel,
  onConfirm,
  disabled,
  variant = "destructive",
}: {
  label: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  disabled?: boolean;
  variant?: "destructive" | "outline" | "secondary";
}) {
  const [armed, setArmed] = useState(false);

  if (!armed) {
    return (
      <Button
        type="button"
        variant={variant}
        size="sm"
        disabled={disabled}
        onClick={() => setArmed(true)}
      >
        {label}
      </Button>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5">
      <Button
        type="button"
        variant="destructive"
        size="sm"
        disabled={disabled}
        onClick={() => {
          setArmed(false);
          onConfirm();
        }}
      >
        {confirmLabel}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={disabled}
        onClick={() => setArmed(false)}
      >
        {cancelLabel}
      </Button>
    </div>
  );
}
