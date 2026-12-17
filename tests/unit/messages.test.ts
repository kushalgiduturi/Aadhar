import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import hi from "@/messages/hi.json";
import te from "@/messages/te.json";

type Dict = { [key: string]: string | Dict };

function flattenKeys(dict: Dict, prefix = ""): string[] {
  return Object.entries(dict)
    .flatMap(([key, value]) => {
      const path = prefix ? `${prefix}.${key}` : key;
      return typeof value === "string" ? [path] : flattenKeys(value, path);
    })
    .sort();
}

function flattenValues(dict: Dict): string[] {
  return Object.values(dict).flatMap((value) =>
    typeof value === "string" ? [value] : flattenValues(value),
  );
}

const locales: Record<string, Dict> = { en, hi, te };

describe("message dictionaries", () => {
  it.each(["hi", "te"])("%s has exactly the same keys as en", (locale) => {
    expect(flattenKeys(locales[locale]!)).toEqual(flattenKeys(en));
  });

  it.each(Object.keys(locales))("%s has no empty strings", (locale) => {
    for (const value of flattenValues(locales[locale]!)) {
      expect(value.trim()).not.toBe("");
    }
  });

  it.each(Object.keys(locales))("%s contains no em dashes", (locale) => {
    for (const value of flattenValues(locales[locale]!)) {
      expect(value).not.toContain("—");
    }
  });

  it("uses the exact portal title in English", () => {
    expect(en.header.title).toBe("Citizen Services Portal (Academic Prototype)");
  });

  it("uses the exact academic notice text in English", () => {
    expect(en.notice.text).toBe(
      "Academic prototype. Not an official Government of India website. For real services use the official portals linked on each page.",
    );
  });
});
