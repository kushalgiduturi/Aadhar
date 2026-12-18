import type { SchemeMeta } from "./schemes-schema";

type CountSource = SchemeMeta["countSource"];

/** Message keys (schemes namespace) for a count: exact and dated when live, approximate otherwise. */
export function countKeys(source: CountSource) {
  return source === "live"
    ? ({ note: "asOf", badge: "countBadge", intro: "stateIntro" } as const)
    : ({ note: "approximate", badge: "countBadgeApprox", intro: "stateIntroApprox" } as const);
}
