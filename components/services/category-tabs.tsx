"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import type { CategorySlug } from "@/lib/data/services-schema";
import { cn } from "@/lib/utils";

export type CategoryTabsProps = {
  tabs: { slug: CategorySlug; label: string }[];
  selected: CategorySlug;
  onSelect: (slug: CategorySlug) => void;
  label: string;
  scrollLabels: { left: string; right: string };
  panels: Record<CategorySlug, ReactNode>;
  /** True once the URL-aware tabs have replaced the static fallback. */
  ready?: boolean;
};

const smooth = (): ScrollBehavior =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

export function CategoryTabs({ tabs, selected, onSelect, label, scrollLabels, panels, ready }: CategoryTabsProps) {
  const stripRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Keep the selected pill visible inside the strip (deep links, first paint), without moving the page.
  const selectedIndex = tabs.findIndex((t) => t.slug === selected);
  useEffect(() => {
    const strip = stripRef.current;
    const tab = tabRefs.current[selectedIndex];
    if (!strip || !tab) return;
    const left = tab.offsetLeft - strip.offsetLeft;
    if (left < strip.scrollLeft || left + tab.offsetWidth > strip.scrollLeft + strip.clientWidth) {
      strip.scrollLeft = left;
    }
  }, [selectedIndex]);

  function activate(index: number) {
    const tab = tabs[index];
    if (!tab) return;
    onSelect(tab.slug);
    const el = tabRefs.current[index];
    el?.focus();
    el?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: smooth() });
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = tabs.length - 1;
    const next =
      e.key === "ArrowRight" ? (index === last ? 0 : index + 1)
      : e.key === "ArrowLeft" ? (index === 0 ? last : index - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : null;
    if (next === null) return;
    e.preventDefault();
    activate(next);
  }

  function scrollStrip(direction: 1 | -1) {
    const strip = stripRef.current;
    strip?.scrollBy({ left: direction * strip.clientWidth * 0.8, behavior: smooth() });
  }

  const arrow = (dir: "left" | "right") => (
    <button
      type="button"
      data-scroll={dir}
      tabIndex={-1}
      aria-hidden="true"
      title={dir === "left" ? scrollLabels.left : scrollLabels.right}
      onClick={() => scrollStrip(dir === "left" ? -1 : 1)}
      className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-surface text-brand-900 hover:bg-brand-50"
    >
      {dir === "left" ? <ChevronLeft className="size-5" /> : <ChevronRight className="size-5" />}
    </button>
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex min-w-0 items-center gap-2">
        {arrow("left")}
        <div
          ref={stripRef}
          role="tablist"
          aria-label={label}
          data-ready={ready ? "true" : undefined}
          className="flex min-w-0 flex-1 snap-x snap-mandatory gap-2 overflow-x-auto py-1 [scrollbar-width:thin]"
        >
          {tabs.map((tab, i) => {
            const isSelected = tab.slug === selected;
            return (
              <button
                key={tab.slug}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`tab-${tab.slug}`}
                aria-selected={isSelected}
                aria-controls={`panel-${tab.slug}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => activate(i)}
                onKeyDown={(e) => onKeyDown(e, i)}
                className={cn(
                  "shrink-0 snap-start whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold",
                  isSelected ? "border-brand-700 bg-brand-700 text-white" : "border-line bg-surface text-brand-900 hover:bg-brand-50",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
        {arrow("right")}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.slug}
          role="tabpanel"
          id={`panel-${tab.slug}`}
          aria-labelledby={`tab-${tab.slug}`}
          tabIndex={0}
          hidden={tab.slug !== selected}
        >
          {panels[tab.slug]}
        </div>
      ))}
    </div>
  );
}
