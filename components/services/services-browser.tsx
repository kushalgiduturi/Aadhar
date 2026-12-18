"use client";

import { useSearchParams } from "next/navigation";
import { DEFAULT_CATEGORY, isCategorySlug, type CategorySlug } from "@/lib/data/services-schema";
import { CategoryTabs, type CategoryTabsProps } from "./category-tabs";

type ServicesBrowserProps = Omit<CategoryTabsProps, "selected" | "onSelect">;

/** Reads and writes ?category=. Must sit inside <Suspense> (useSearchParams on a static page). */
export function ServicesBrowser(props: ServicesBrowserProps) {
  const param = useSearchParams().get("category");
  const selected: CategorySlug = isCategorySlug(param) ? param : DEFAULT_CATEGORY;

  // replaceState keeps tab changes out of the back history; Next syncs useSearchParams with it.
  const onSelect = (slug: CategorySlug) => window.history.replaceState(null, "", `?category=${slug}`);

  return <CategoryTabs {...props} selected={selected} onSelect={onSelect} ready />;
}
