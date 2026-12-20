import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export function Pagination({
  pathname,
  query,
  page,
  totalPages,
  labels,
}: {
  pathname: string;
  query: Record<string, string | undefined>;
  page: number;
  totalPages: number;
  labels: { page: string; prev: string; next: string };
}) {
  if (totalPages <= 1) return null;

  const clean = (nextPage: number) => {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(query)) {
      if (v) out[k] = v;
    }
    if (nextPage > 1) out.hal = String(nextPage);
    return out;
  };

  return (
    <nav className="mt-6 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-text-2">{labels.page}</p>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Button asChild variant="outline" size="sm">
            <Link href={{ pathname, query: clean(page - 1) }}>
              <ChevronLeft aria-hidden />
              {labels.prev}
            </Link>
          </Button>
        ) : null}
        {page < totalPages ? (
          <Button asChild variant="outline" size="sm">
            <Link href={{ pathname, query: clean(page + 1) }}>
              {labels.next}
              <ChevronRight aria-hidden />
            </Link>
          </Button>
        ) : null}
      </div>
    </nav>
  );
}
