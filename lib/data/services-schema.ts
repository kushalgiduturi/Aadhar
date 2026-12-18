import { z } from "@/lib/data/zod";

export const CATEGORY_SLUGS = [
  "utility-bill-payments",
  "mera-ration",
  "transport",
  "health-wellness",
  "police-legal",
  "education-skills-employment",
  "travel",
  "e-district",
  "social-security-pensioners",
  "bfsi",
  "dbt",
  "women-child-senior-citizens",
  "agriculture-rural-development",
  "environment-sustainability",
  "general-services",
] as const;

export type CategorySlug = (typeof CATEGORY_SLUGS)[number];

export const DEFAULT_CATEGORY: CategorySlug = "utility-bill-payments";

export function isCategorySlug(s: string | null): s is CategorySlug {
  return s !== null && (CATEGORY_SLUGS as readonly string[]).includes(s);
}

export const serviceSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  name: z
    .string()
    .trim()
    .min(1)
    .refine((s) => !s.includes("\u2014"), "must not contain an em dash"),
  monogram: z.string().regex(/^[A-Z0-9]{2}$/),
  /** Present only on the one working service. */
  href: z.literal("/services/aadhaar").optional(),
});

export const categorySchema = z.object({
  slug: z.enum(CATEGORY_SLUGS),
  services: z.array(serviceSchema).min(1),
});

export type Service = z.infer<typeof serviceSchema>;
export type ServiceCategory = z.infer<typeof categorySchema>;
