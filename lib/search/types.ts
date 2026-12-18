export type SearchKind = "scheme" | "service" | "category";

export interface SearchDoc {
  id: string;
  kind: SearchKind;
  title: string;
  /** Secondary searchable text shown under the title (jurisdiction or category name). */
  context: string;
  href: string;
  external: boolean;
}

export interface SearchGroup {
  kind: SearchKind;
  items: SearchDoc[];
}

export interface SearchResults {
  state: "idle" | "none" | "results";
  groups: SearchGroup[];
}
