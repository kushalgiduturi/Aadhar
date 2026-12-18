import { z } from "@/lib/data/zod";

export const STATE_SLUGS = [
  "tamil-nadu",
  "kerala",
  "karnataka",
  "andhra-pradesh",
  "telangana",
  "puducherry",
  "lakshadweep",
] as const;

export type StateSlug = (typeof STATE_SLUGS)[number];
export type JurisdictionSlug = StateSlug | "central";

export const TAG_KEYS = [
  "students",
  "women",
  "farmers",
  "bpl",
  "youth",
  "senior-citizens",
  "disability",
  "health",
  "education",
  "skills",
  "financial-support",
  "housing",
  "entrepreneurs",
  "sc-st",
  "fishers",
  "workers",
  "children",
] as const;

export type TagKey = (typeof TAG_KEYS)[number];

const MYSCHEME_URL = /^https:\/\/www\.myscheme\.gov\.in\/schemes\/[a-z0-9-]+$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const noEmDash = (s: string) => !s.includes("—");

const text = z.string().trim().min(1).refine(noEmDash, "must not contain an em dash");

export const schemeSchema = z.object({
  title: text,
  ministry: text,
  summary: text.pipe(z.string().max(160)),
  tags: z.array(z.enum(TAG_KEYS)).min(1).max(4),
  url: z.string().regex(MYSCHEME_URL, "must be an https myscheme.gov.in/schemes/<slug> URL"),
  sourceJurisdiction: z.enum(STATE_SLUGS).optional(),
});

const countSource = z.enum(["live", "fallback"]);

export const jurisdictionFileSchema = z.object({
  fetchedAt: z.string().regex(ISO_DATE),
  jurisdiction: z.enum([...STATE_SLUGS, "central"]),
  name: text,
  liveCount: z.number().int().nonnegative(),
  countSource,
  schemes: z.array(schemeSchema),
});

export const metaSchema = z.object({
  fetchedAt: z.string().regex(ISO_DATE),
  total: z.number().int().positive(),
  state: z.number().int().positive(),
  central: z.number().int().positive(),
  countSource,
});

export type Scheme = z.infer<typeof schemeSchema>;
export type JurisdictionFile = z.infer<typeof jurisdictionFileSchema>;
export type SchemeMeta = z.infer<typeof metaSchema>;
