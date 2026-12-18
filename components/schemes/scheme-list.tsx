"use client";

import { useState } from "react";
import type { Scheme, StateSlug, TagKey } from "@/lib/data/schemes-schema";
import { cn } from "@/lib/utils";
import { SchemeCard } from "./scheme-card";

type SchemeListProps = {
  schemes: Scheme[];
  tagLabels: Record<TagKey, string>;
  ctaLabel: string;
  newTabLabel: string;
  borrowedLabels: Partial<Record<StateSlug, string>>;
  contentLang?: "en";
  filterLabel: string;
  allLabel: string;
  /** Contains {shown} and {total}. */
  showingTemplate: string;
};

export function SchemeList({
  schemes,
  tagLabels,
  ctaLabel,
  newTabLabel,
  borrowedLabels,
  contentLang,
  filterLabel,
  allLabel,
  showingTemplate,
}: SchemeListProps) {
  const [active, setActive] = useState<TagKey | null>(null);
  const tags = [...new Set(schemes.flatMap((s) => s.tags))];
  const visible = active ? schemes.filter((s) => s.tags.includes(active)) : schemes;
  const showing = showingTemplate.replace("{shown}", String(visible.length)).replace("{total}", String(schemes.length));

  const chip = (key: TagKey | null, label: string) => (
    <button
      key={key ?? "all"}
      type="button"
      aria-pressed={active === key}
      onClick={() => setActive(key)}
      className={cn(
        "rounded-full border px-3 py-1 text-sm font-semibold",
        active === key ? "border-brand-700 bg-brand-700 text-white" : "border-line bg-surface text-brand-900 hover:bg-brand-50",
      )}
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label={filterLabel} className="flex flex-wrap gap-2">
        {chip(null, allLabel)}
        {tags.map((t) => chip(t, tagLabels[t]))}
      </div>
      <p aria-live="polite" className="text-sm text-ink-muted">
        {showing}
      </p>
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((s) => (
          <li key={s.url}>
            <SchemeCard
              scheme={s}
              tagLabels={tagLabels}
              ctaLabel={ctaLabel}
              newTabLabel={newTabLabel}
              borrowedLabel={s.sourceJurisdiction ? borrowedLabels[s.sourceJurisdiction] : undefined}
              contentLang={contentLang}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
