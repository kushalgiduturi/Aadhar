import andhraPradesh from "@/data/schemes/andhra-pradesh.json";
import central from "@/data/schemes/central.json";
import karnataka from "@/data/schemes/karnataka.json";
import kerala from "@/data/schemes/kerala.json";
import lakshadweep from "@/data/schemes/lakshadweep.json";
import meta from "@/data/schemes/meta.json";
import puducherry from "@/data/schemes/puducherry.json";
import tamilNadu from "@/data/schemes/tamil-nadu.json";
import telangana from "@/data/schemes/telangana.json";
import { validateDataset } from "./schemes-rules";
import {
  STATE_SLUGS,
  jurisdictionFileSchema,
  metaSchema,
  type JurisdictionFile,
  type SchemeMeta,
  type StateSlug,
} from "./schemes-schema";

const raw: Record<StateSlug | "central", unknown> = {
  "tamil-nadu": tamilNadu,
  kerala,
  karnataka,
  "andhra-pradesh": andhraPradesh,
  telangana,
  puducherry,
  lakshadweep,
  central,
};

const files = Object.fromEntries(
  Object.entries(raw).map(([slug, data]) => [slug, jurisdictionFileSchema.parse(data)]),
) as Record<StateSlug | "central", JurisdictionFile>;
const schemeMeta: SchemeMeta = metaSchema.parse(meta);

const violations = validateDataset(Object.values(files));
if (violations.length > 0) {
  throw new Error(`Invalid scheme data:\n${violations.join("\n")}`);
}

export function isStateSlug(s: string): s is StateSlug {
  return (STATE_SLUGS as readonly string[]).includes(s);
}

export function getStateSchemes(slug: StateSlug): JurisdictionFile {
  return files[slug];
}

export function getAllStates(): JurisdictionFile[] {
  return STATE_SLUGS.map((slug) => files[slug]);
}

export function getCentralSchemes(): JurisdictionFile {
  return files.central;
}

export function getSchemeMeta(): SchemeMeta {
  return schemeMeta;
}
