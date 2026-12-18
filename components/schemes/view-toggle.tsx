"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type View = "state" | "central";

type ViewToggleProps = {
  labels: Record<View, string>;
  counts: Record<View, string>;
  stateView: ReactNode;
  centralView: ReactNode;
};

export function ViewToggle({ labels, counts, stateView, centralView }: ViewToggleProps) {
  const [view, setView] = useState<View>("state");
  const views: View[] = ["state", "central"];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2">
        {views.map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            onClick={() => setView(v)}
            className={cn(
              "inline-flex items-center gap-2 rounded-control border px-4 py-2 text-sm font-semibold",
              view === v ? "border-brand-700 bg-brand-700 text-white" : "border-line bg-surface text-brand-900 hover:bg-brand-50",
            )}
          >
            {labels[v]}
            <span
              className={cn(
                "rounded-chip px-2 py-0.5 text-xs tabular-nums",
                view === v ? "bg-white text-brand-900" : "bg-brand-100 text-brand-900",
              )}
            >
              {counts[v]}
            </span>
          </button>
        ))}
      </div>
      <div>{view === "state" ? stateView : centralView}</div>
    </div>
  );
}
