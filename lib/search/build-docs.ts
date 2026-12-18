import { getAllStates, getCentralSchemes } from "@/lib/data/schemes";
import type { StateSlug } from "@/lib/data/schemes-schema";
import type { CategorySlug } from "@/lib/data/services-schema";
import { SERVICE_CATEGORIES } from "@/data/services";
import type { SearchDoc } from "./types";

export interface BuildDocsInput {
  /** Localised category display names. */
  categoryNames: Record<CategorySlug, string>;
  /** Localised jurisdiction labels shown as scheme context. */
  schemeContext: { central: string; states: Record<StateSlug, string> };
}

const categoryHref = (slug: CategorySlug) => `/services?category=${slug}`;

export function buildDocs({ categoryNames, schemeContext }: BuildDocsInput): SearchDoc[] {
  const docs: SearchDoc[] = [];

  const jurisdictions = [
    { slug: "central" as const, label: schemeContext.central, file: getCentralSchemes() },
    ...getAllStates().map((file) => ({
      slug: file.jurisdiction as StateSlug,
      label: schemeContext.states[file.jurisdiction as StateSlug],
      file,
    })),
  ];
  for (const { slug, label, file } of jurisdictions) {
    file.schemes.forEach((s, i) => {
      docs.push({
        id: `scheme:${slug}:${i}`,
        kind: "scheme",
        title: s.title,
        context: label,
        href: s.url,
        external: true,
      });
    });
  }

  for (const cat of SERVICE_CATEGORIES) {
    for (const svc of cat.services) {
      docs.push({
        id: `service:${cat.slug}:${svc.id}`,
        kind: "service",
        title: svc.name,
        context: categoryNames[cat.slug],
        href: svc.href ?? categoryHref(cat.slug),
        external: false,
      });
    }
    docs.push({
      id: `category:${cat.slug}`,
      kind: "category",
      title: categoryNames[cat.slug],
      context: "",
      href: categoryHref(cat.slug),
      external: false,
    });
  }

  return docs;
}
