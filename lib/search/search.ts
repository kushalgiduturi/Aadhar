import Fuse from "fuse.js";
import type { SearchDoc, SearchGroup, SearchKind, SearchResults } from "./types";

export const MIN_QUERY_LENGTH = 2;
export const MAX_PER_GROUP = 5;
export const FUSE_THRESHOLD = 0.3;

const KIND_ORDER: SearchKind[] = ["scheme", "service", "category"];

export function createSearch(docs: SearchDoc[]): (query: string) => SearchResults {
  const indexes = KIND_ORDER.map((kind) => ({
    kind,
    fuse: new Fuse(
      docs.filter((d) => d.kind === kind),
      {
        keys: [
          { name: "title", weight: 0.8 },
          { name: "context", weight: 0.2 },
        ],
        threshold: FUSE_THRESHOLD,
        ignoreLocation: true,
        useExtendedSearch: false,
      },
    ),
  }));

  return (query) => {
    const q = query.trim();
    if (q.length < MIN_QUERY_LENGTH) return { state: "idle", groups: [] };
    const groups: SearchGroup[] = [];
    for (const { kind, fuse } of indexes) {
      const items = fuse
        .search(q, { limit: MAX_PER_GROUP })
        .map((r) => r.item);
      if (items.length > 0) groups.push({ kind, items });
    }
    return groups.length > 0 ? { state: "results", groups } : { state: "none", groups: [] };
  };
}
