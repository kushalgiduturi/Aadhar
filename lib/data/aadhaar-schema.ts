import { z } from "@/lib/data/zod";

export const AADHAAR_GROUP_IDS = ["plan-enrolment", "update-services", "get-aadhaar", "keep-secure", "check-status"] as const;
export type AadhaarGroupId = (typeof AADHAAR_GROUP_IDS)[number];

export const AADHAAR_ITEM_IDS = [
  "book-appointment",
  "locate-centre",
  "update-address",
  "update-biometrics",
  "update-dob",
  "update-documents",
  "update-email",
  "update-mobile",
  "update-name",
  "report-death",
  "download-aadhaar",
  "download-ekyc",
  "order-pvc",
  "retrieve-uid",
  "download-masked",
  "virtual-id",
  "lock-aadhaar",
  "lock-biometrics",
  "check-pvc-status",
  "check-aadhaar-status",
  "check-bank-seeding",
  "check-email-mobile",
  "check-update-status",
  "check-grievance",
] as const;
export type AadhaarItemId = (typeof AADHAAR_ITEM_IDS)[number];

export const aadhaarItemSchema = z
  .object({
    id: z.enum(AADHAAR_ITEM_IDS),
    href: z.literal("/services/aadhaar/update-address").optional(),
    officialUrl: z.literal("https://uidai.gov.in/").optional(),
    inPerson: z.literal(true).optional(),
  })
  .refine((i) => Boolean(i.href) !== Boolean(i.officialUrl), "exactly one of href or officialUrl");

export const aadhaarGroupSchema = z.object({
  id: z.enum(AADHAAR_GROUP_IDS),
  highlight: z.boolean(),
  items: z.array(aadhaarItemSchema).min(1),
});

export type AadhaarItem = z.infer<typeof aadhaarItemSchema>;
export type AadhaarGroup = z.infer<typeof aadhaarGroupSchema>;
