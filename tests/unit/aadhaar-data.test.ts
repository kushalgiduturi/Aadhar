import { describe, expect, it } from "vitest";
import { AADHAAR_GROUPS } from "@/data/services";
import { AADHAAR_GROUP_IDS, AADHAAR_ITEM_IDS, aadhaarItemSchema } from "@/lib/data/aadhaar-schema";
import en from "@/messages/en.json";
import hi from "@/messages/hi.json";
import te from "@/messages/te.json";

const NAMES = [
  "Book an Appointment",
  "Locate Enrolment Centre",
  "Update Address",
  "Update Biometrics",
  "Update Date of Birth",
  "Update Documents",
  "Update Email",
  "Update Mobile Number",
  "Update Name",
  "Report Death for Deactivation of Aadhaar",
  "Download Aadhaar",
  "Download Offline e-KYC",
  "Order Aadhaar PVC Card",
  "Retrieve Aadhaar Number / EID / SID",
  "Download Masked Aadhaar",
  "Generate / Retrieve Virtual ID",
  "Lock / Unlock Aadhaar",
  "Lock / Unlock Biometrics",
  "Check Aadhaar PVC Card Order Status",
  "Check Aadhaar Status",
  "Check Bank Seeding Status",
  "Check Email / Mobile Link",
  "Check Enrolment / Update Status",
  "Check Grievance / Feedback Status",
];

const items = () => AADHAAR_GROUPS.flatMap((g) => g.items);
type Dict = { aadhaar?: { groups?: Record<string, string>; items?: Record<string, string> } };

describe("Aadhaar menu data", () => {
  it("has the 5 groups and 24 items in order", () => {
    expect(AADHAAR_GROUPS.map((g) => g.id)).toEqual([...AADHAAR_GROUP_IDS]);
    expect(items().map((i) => i.id)).toEqual([...AADHAAR_ITEM_IDS]);
    expect(AADHAAR_GROUPS.map((g) => g.items.length)).toEqual([2, 8, 4, 4, 6]);
  });

  it("uses the spec's English names", () => {
    const labels = (en as Dict).aadhaar?.items ?? {};
    expect(items().map((i) => labels[i.id])).toEqual(NAMES);
    expect(Object.values((en as Dict).aadhaar?.groups ?? {})).toEqual([
      "Plan Enrolment",
      "Update Services",
      "Get Aadhaar",
      "Keep Aadhaar Secure",
      "Check Status",
    ]);
  });

  it("activates only Update Address; the rest link to UIDAI", () => {
    const active = items().filter((i) => i.href);
    expect(active).toEqual([{ id: "update-address", href: "/services/aadhaar/update-address" }]);
    const rest = items().filter((i) => !i.href);
    expect(rest).toHaveLength(23);
    for (const i of rest) expect(i.officialUrl, i.id).toBe("https://uidai.gov.in/");
  });

  it("marks only Update Biometrics in-person and only Update Services highlighted", () => {
    expect(items().filter((i) => i.inPerson).map((i) => i.id)).toEqual(["update-biometrics"]);
    expect(AADHAAR_GROUPS.filter((g) => g.highlight).map((g) => g.id)).toEqual(["update-services"]);
  });

  it("rejects items with both or neither link", () => {
    expect(
      aadhaarItemSchema.safeParse({
        id: "update-email",
        href: "/services/aadhaar/update-address",
        officialUrl: "https://uidai.gov.in/",
      }).success,
    ).toBe(false);
    expect(aadhaarItemSchema.safeParse({ id: "update-email" }).success).toBe(false);
  });

  it("labels every group and item in en, hi and te", () => {
    for (const dict of [en, hi, te] as Dict[]) {
      for (const g of AADHAAR_GROUP_IDS) expect(dict.aadhaar?.groups?.[g], g).toBeTruthy();
      for (const i of AADHAAR_ITEM_IDS) expect(dict.aadhaar?.items?.[i], i).toBeTruthy();
    }
  });
});
