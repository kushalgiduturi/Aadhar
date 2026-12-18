"use client";

import { Search, X } from "lucide-react";
import { IntlMessageFormat } from "intl-messageformat";
import { useMemo, useRef, useState } from "react";
import { SearchResultItem } from "@/components/landing/search-result-item";
import { createSearch } from "@/lib/search/search";
import type { SearchDoc, SearchKind } from "@/lib/search/types";

export type SearchLabels = {
  placeholder: string;
  inputLabel: string;
  idleHint: string;
  noResults: string;
  /** ICU plural message taking `{count}`. */
  resultCount: string;
  groupSchemes: string;
  groupServices: string;
  groupCategories: string;
  newTab: string;
  clear: string;
};

type GlobalSearchProps = { docs: SearchDoc[]; labels: SearchLabels; locale?: string };

export function GlobalSearch({ docs, labels, locale = "en" }: GlobalSearchProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const search = useMemo(() => createSearch(docs), [docs]);
  const results = search(query);

  const groupLabel: Record<SearchKind, string> = {
    scheme: labels.groupSchemes,
    service: labels.groupServices,
    category: labels.groupCategories,
  };
  const total = results.groups.reduce((n, g) => n + g.items.length, 0);
  const status =
    results.state === "idle"
      ? labels.idleHint
      : results.state === "none"
        ? labels.noResults
        : String(new IntlMessageFormat(labels.resultCount, locale).format({ count: total }));

  const clear = () => {
    setQuery("");
    inputRef.current?.focus();
  };

  return (
    <form role="search" onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-3">
      <label htmlFor="global-search" className="sr-only">
        {labels.inputLabel}
      </label>
      <div className="relative">
        <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-ink-muted" />
        <input
          ref={inputRef}
          id="global-search"
          type="search"
          value={query}
          autoComplete="off"
          placeholder={labels.placeholder}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              clear();
            }
          }}
          className="w-full rounded-control border border-line bg-surface py-3 pl-10 pr-10 text-base text-ink placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            onClick={clear}
            aria-label={labels.clear}
            className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-control text-ink-muted hover:text-ink"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>
      <p role="status" className="text-sm text-ink-muted">
        {status}
      </p>
      {results.groups.map((group) => (
        <section key={group.kind} className="flex flex-col gap-2">
          <h2 className="text-lg font-bold text-brand-900">{groupLabel[group.kind]}</h2>
          <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface">
            {group.items.map((doc) => (
              <SearchResultItem key={doc.id} doc={doc} newTabLabel={labels.newTab} />
            ))}
          </ul>
        </section>
      ))}
    </form>
  );
}
