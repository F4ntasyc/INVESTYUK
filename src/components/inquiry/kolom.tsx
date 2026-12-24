import { CircleAlert } from "lucide-react";

/** Keterangan salah di bawah kolom; dirujuk aria-describedby kolomnya. */
export function PesanSalah({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <p id={id} className="salah">
      <CircleAlert aria-hidden />
      {children}
    </p>
  );
}

type Props = Omit<React.ComponentProps<"input">, "id"> & {
  id: string;
  label: React.ReactNode;
  opsional?: string;
  bantuan?: string;
  salah?: string | null;
};

/** Satu isian: label, kolom, bantuan, dan pesan salahnya. */
export function Kolom({ id, label, opsional, bantuan, salah, ...isian }: Props) {
  const rujukan = [bantuan && `${id}-hint`, salah && `${id}-err`].filter(Boolean).join(" ");
  return (
    <div className="kolom">
      <label htmlFor={id}>
        {label}
        {opsional ? <span> {opsional}</span> : null}
      </label>
      <input
        id={id}
        aria-invalid={salah ? true : undefined}
        aria-describedby={rujukan || undefined}
        {...isian}
      />
      {bantuan ? (
        <p id={`${id}-hint`} className="bantuan">
          {bantuan}
        </p>
      ) : null}
      {salah ? <PesanSalah id={`${id}-err`}>{salah}</PesanSalah> : null}
    </div>
  );
}
