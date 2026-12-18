"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";

type DocumentsAccordionProps = {
  label: string;
  hint: string;
  source: string;
  items: { id: string; label: string }[];
};

export function DocumentsAccordion({ label, hint, source, items }: DocumentsAccordionProps) {
  const [open, setOpen] = useState(false);
  const uid = useId();
  const buttonId = `${uid}-button`;
  const regionId = `${uid}-region`;

  return (
    <div className="rounded-card border border-line bg-surface">
      <button
        type="button"
        id={buttonId}
        aria-expanded={open}
        aria-controls={regionId}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-4 rounded-card px-6 py-4 text-left"
      >
        <span className="flex min-w-0 flex-col gap-1">
          <span className="text-lg font-bold text-brand-900">{label}</span>
          <span className="text-sm text-ink-muted">{hint}</span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn("size-5 shrink-0 text-brand-700 motion-safe:transition-transform", open && "rotate-180")}
        />
      </button>
      {/* The grid-rows trick animates height; the transition is dropped under reduced motion. */}
      <div
        id={regionId}
        role="region"
        aria-labelledby={buttonId}
        className={cn(
          "grid motion-safe:transition-[grid-template-rows,visibility] motion-safe:duration-200",
          open ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="flex flex-col gap-3 border-t border-line px-6 py-4">
            <ul className="flex list-disc flex-col gap-2 pl-5 text-base text-ink">
              {items.map((item) => (
                <li key={item.id}>{item.label}</li>
              ))}
            </ul>
            <p className="text-sm text-ink-muted">{source}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
