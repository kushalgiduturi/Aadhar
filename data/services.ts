import { z } from "@/lib/data/zod";
import { aadhaarGroupSchema, type AadhaarGroup, type AadhaarItemId } from "@/lib/data/aadhaar-schema";
import { categorySchema, type CategorySlug, type ServiceCategory } from "@/lib/data/services-schema";

/** Two-letter tile text: initials of the first two words, or the first two letters of a single word. */
function monogram(name: string): string {
  const words = name.split(/[\s/&()-]+/).filter((w) => /^[A-Za-z0-9]/.test(w));
  const letters = words.length > 1 ? `${words[0]![0]}${words[1]![0]}` : words[0]!.slice(0, 2);
  return letters.toUpperCase();
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const service = (name: string, href?: "/services/aadhaar") => ({
  id: slugify(name),
  name,
  monogram: monogram(name),
  ...(href ? { href } : {}),
});

const raw: Array<{ slug: CategorySlug; names: string[] }> = [
  {
    slug: "utility-bill-payments",
    names: [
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
    ],
  },
  { slug: "mera-ration", names: ["One Nation One Ration Card (ONORC)", "Ration Card Allocation Details", "Fair Price Shop Locator"] },
  { slug: "transport", names: ["Sarathi Driving Licence Services", "Vahan Vehicle Registration", "mParivahan Virtual RC"] },
  { slug: "health-wellness", names: ["Ayushman Bharat (ABHA) Generation", "CoWIN Certificate Validation", "e-Sanjeevani Teleconsultation"] },
  { slug: "police-legal", names: ["e-Courts Case Status Tracker", "Online FIR Filing Portal", "National Cyber Crime Reporting"] },
  { slug: "education-skills-employment", names: ["National Career Service (NCS)", "AICTE Student Portal", "SWAYAM Online Certifications"] },
  { slug: "travel", names: ["IRCTC Rail Ticket Integration", "Tourism Department e-Passes", "Indian Visa Online Ingestion"] },
  { slug: "e-district", names: ["Income Certificate Issuance", "Domicile/Residence Verification", "Caste Certificate Attestation"] },
  { slug: "social-security-pensioners", names: ["Jeevan Pramaan Digital Life Certificate", "EPFO Member Portal", "National Pension System (NPS)"] },
  { slug: "bfsi", names: ["Jan Dhan Yojana Account Access", "Atal Pension Yojana (APY)", "Pradhan Mantri Mudra Loan Services"] },
  { slug: "dbt", names: ["Public Financial Management System (PFMS) Tracker", "LPG Subsidy Payout", "PM-KISAN Ledger"] },
  { slug: "women-child-senior-citizens", names: ["POSHAN Abhiyaan Tracker", "Sukanya Samriddhi Yojana", "Senior Citizen Card Processing"] },
  { slug: "agriculture-rural-development", names: ["Soil Health Card Directory", "e-NAM Agri Market Exchange", "Kisan Credit Card Portal"] },
  { slug: "environment-sustainability", names: ["PARIVESH Clearance Tracking", "National Clean Air Programme Dashboard", "Rooftop Solar Subsidy"] },
  { slug: "general-services", names: ["PAN Card Issuance/Correction", "e-Post Services (India Post)", "Election Commission Voter Services"] },
];

export const SERVICE_CATEGORIES: ServiceCategory[] = z.array(categorySchema).parse(
  raw.map(({ slug, names }) => ({
    slug,
    services: names.map((n) => service(n, n === "Aadhaar" ? "/services/aadhaar" : undefined)),
  })),
);

export function getCategory(slug: CategorySlug): ServiceCategory {
  return SERVICE_CATEGORIES.find((c) => c.slug === slug)!;
}

// Aadhaar services menu (UIDAI groups, image 2). Only Update Address works; the rest
// point to the stable UIDAI homepage (deep links currently live on a beta subdomain).
const UIDAI = "https://uidai.gov.in/" as const;
const official = (id: AadhaarItemId, extra: { inPerson?: true } = {}) => ({ id, officialUrl: UIDAI, ...extra });

export const AADHAAR_GROUPS: AadhaarGroup[] = z.array(aadhaarGroupSchema).parse([
  { id: "plan-enrolment", highlight: false, items: [official("book-appointment"), official("locate-centre")] },
  {
    id: "update-services",
    highlight: true,
    items: [
      { id: "update-address", href: "/services/aadhaar/update-address" },
      official("update-biometrics", { inPerson: true }),
      official("update-dob"),
      official("update-documents"),
      official("update-email"),
      official("update-mobile"),
      official("update-name"),
      official("report-death"),
    ],
  },
  {
    id: "get-aadhaar",
    highlight: false,
    items: [official("download-aadhaar"), official("download-ekyc"), official("order-pvc"), official("retrieve-uid")],
  },
  {
    id: "keep-secure",
    highlight: false,
    items: [official("download-masked"), official("virtual-id"), official("lock-aadhaar"), official("lock-biometrics")],
  },
  {
    id: "check-status",
    highlight: false,
    items: [
      official("check-pvc-status"),
      official("check-aadhaar-status"),
      official("check-bank-seeding"),
      official("check-email-mobile"),
      official("check-update-status"),
      official("check-grievance"),
    ],
  },
]);
