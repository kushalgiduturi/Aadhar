import { describe, expect, it } from "vitest";
import { SERVICE_CATEGORIES, getCategory } from "@/data/services";
import { CATEGORY_SLUGS, isCategorySlug } from "@/lib/data/services-schema";
import en from "@/messages/en.json";
import hi from "@/messages/hi.json";
import te from "@/messages/te.json";

const UTILITY = [
  "Aadhaar",
  "DIGIPIN",
  "eSampark Chandigarh",
  "HP Gas",
  "Indian Oil",
  "Jammu & Kashmir Hospitality & Protocol",
  "Ministry of Petroleum and Natural Gas",
  "MP e-Nagar Palika",
  "MP RCMS",
  "Municipal Administration and Urban Development",
  "Passport Seva",
  "PHED (Haryana)",
  "Prasar Bharati (Doordarshan)",
  "Shram Sewa",
  "Telangana MeeSeva",
  "Telecom Regulatory Authority of India",
  "Uttarakhand Power Corporation Limited",
];

const names = (slug: Parameters<typeof getCategory>[0]) => getCategory(slug).services.map((s) => s.name);
const allServices = () => SERVICE_CATEGORIES.flatMap((c) => c.services);

describe("services data", () => {
  it("lists the 15 categories in spec order", () => {
    expect(SERVICE_CATEGORIES.map((c) => c.slug)).toEqual([...CATEGORY_SLUGS]);
    expect(CATEGORY_SLUGS).toHaveLength(15);
  });

  it("has exactly the 17 utility cards in order", () => {
    expect(names("utility-bill-payments")).toEqual(UTILITY);
  });

  it("enables only Aadhaar", () => {
    const enabled = allServices().filter((s) => s.href);
    expect(enabled).toHaveLength(1);
    expect(enabled[0]).toMatchObject({ id: "aadhaar", href: "/services/aadhaar" });
  });

  it("gives every other category exactly 3 coming-soon cards from spec 4.2", () => {
    for (const c of SERVICE_CATEGORIES.slice(1)) expect(c.services, c.slug).toHaveLength(3);
    expect(names("mera-ration")).toEqual([
      "One Nation One Ration Card (ONORC)",
      "Ration Card Allocation Details",
      "Fair Price Shop Locator",
    ]);
    expect(names("transport")).toEqual([
      "Sarathi Driving Licence Services",
      "Vahan Vehicle Registration",
      "mParivahan Virtual RC",
    ]);
    expect(names("general-services")).toEqual([
      "PAN Card Issuance/Correction",
      "e-Post Services (India Post)",
      "Election Commission Voter Services",
    ]);
  });

  it("has unique ids, 2-character monograms and no em dashes", () => {
    const ids = allServices().map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of allServices()) {
      expect(s.monogram, s.id).toMatch(/^[A-Z0-9]{2}$/);
      expect(s.name).not.toContain("—");
    }
  });

  it("labels every category in en, hi and te", () => {
    for (const dict of [en, hi, te]) {
      const labels = (dict as { services?: { categories?: Record<string, string> } }).services?.categories ?? {};
      for (const slug of CATEGORY_SLUGS) expect(labels[slug], slug).toBeTruthy();
    }
  });

  it("recognises only known category slugs", () => {
    expect(isCategorySlug("transport")).toBe(true);
    expect(isCategorySlug("foo")).toBe(false);
    expect(isCategorySlug("")).toBe(false);
    expect(isCategorySlug(null)).toBe(false);
  });
});
