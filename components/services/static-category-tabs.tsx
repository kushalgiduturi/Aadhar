"use client";

import { DEFAULT_CATEGORY } from "@/lib/data/services-schema";
import { CategoryTabs, type CategoryTabsProps } from "./category-tabs";

/** Server-HTML fallback before hydration: the default category, no URL handling yet. */
export function StaticCategoryTabs(props: Omit<CategoryTabsProps, "selected" | "onSelect">) {
  return <CategoryTabs {...props} selected={DEFAULT_CATEGORY} onSelect={() => {}} />;
}
