"use client";

import { ChevronDown, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Input } from "@/components/ui/input";

export function FaqAccordion({
  items,
  searchable = false,
}: {
  items: { id: number; question: string; answer: string }[];
  searchable?: boolean;
}) {
  const t = useTranslations("content.faq");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const filtered = q
    ? items.filter(
        (i) =>
          i.question.toLowerCase().includes(q) ||
          i.answer.toLowerCase().includes(q),
      )
    : items;

  return (
    <div className="space-y-5">
      {searchable ? (
        <div className="relative max-w-xl">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-text-2"
          />
          <label htmlFor="faq-search" className="sr-only">
            {t("searchLabel")}
          </label>
          <Input
            id="faq-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="bg-white pl-11"
          />
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <p className="rounded-card border border-dashed border-border bg-section p-6 text-sm text-text-2">
          {t("empty")}
        </p>
      ) : (
        <div className="divide-y divide-border overflow-hidden rounded-card border border-border bg-white shadow-card">
          {filtered.map((item) => (
            <details key={item.id} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-navy transition-colors hover:bg-section focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none">
                <span>{item.question}</span>
                <ChevronDown
                  aria-hidden
                  className="size-5 shrink-0 text-text-2 transition-transform group-open:rotate-180"
                />
              </summary>
              <div className="px-5 pt-1 pb-5 text-sm leading-relaxed whitespace-pre-line text-text">
                {item.answer}
              </div>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
