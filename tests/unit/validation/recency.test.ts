import { describe, expect, it } from "vitest";
import { findDates, latestDate } from "@/lib/validation/recency";

const ymd = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()];

describe("findDates", () => {
  const cases: [string, string, number[]][] = [
    ["dd/mm/yyyy", "Date 05/11/2026", [2026, 11, 5]],
    ["dd-mm-yyyy", "Date 05-11-2026", [2026, 11, 5]],
    ["dd.mm.yyyy", "Date 05.11.2026", [2026, 11, 5]],
    ["yyyy-mm-dd", "Date 2026-11-05", [2026, 11, 5]],
    ["dd Mon yyyy", "Date 5 Nov 2026", [2026, 11, 5]],
    ["dd Month yyyy", "Date 5 November 2026", [2026, 11, 5]],
    ["Mon dd, yyyy", "Date Nov 5, 2026", [2026, 11, 5]],
    ["Mon yyyy", "Statement Nov 2026", [2026, 11, 1]],
    // Formats common on Indian bank statements and electricity bills.
    ["dd-Mon-yyyy", "Bill Date: 28-Nov-2026", [2026, 11, 28]],
    ["dd/Mon/yyyy", "Bill Date: 28/Nov/2026", [2026, 11, 28]],
    ["dd.Mon.yyyy", "Bill Date: 28.Nov.2026", [2026, 11, 28]],
    ["dd-MON-yy", "Bill Date: 28-NOV-26", [2026, 11, 28]],
    ["dd Mon yy", "Bill Date: 28 Nov 26", [2026, 11, 28]],
    ["dd/mm/yy", "Bill Date: 28/11/26", [2026, 11, 28]],
    ["dd-mm-yy", "Bill Date: 28-11-26", [2026, 11, 28]],
    ["dd.mm.yy", "Bill Date: 28.11.26", [2026, 11, 28]],
    ["Mon-yyyy", "Statement for NOV-2026", [2026, 11, 1]],
  ];
  for (const [label, text, expected] of cases) {
    it(`parses ${label}`, () => {
      const found = findDates(text);
      expect(found).toHaveLength(1);
      expect(ymd(found[0] as Date)).toEqual(expected);
    });
  }
  it("rejects impossible dates", () => {
    expect(findDates("31/02/2026")).toEqual([]);
    expect(findDates("2026-13-01")).toEqual([]);
  });
  it("accepts 29 Feb only in a leap year", () => {
    expect(findDates("29/02/2024")).toHaveLength(1);
    expect(findDates("29/02/2026")).toEqual([]);
  });
  it("rejects impossible dates with a two-digit year", () => {
    expect(findDates("31/02/26")).toEqual([]);
    expect(findDates("31-FEB-26")).toEqual([]);
    expect(findDates("29/02/26")).toEqual([]);
  });
  it("reads two-digit years 00 to 99 as 2000 to 2099", () => {
    expect(ymd(findDates("01/01/00")[0] as Date)).toEqual([2000, 1, 1]);
    expect(ymd(findDates("31/12/99")[0] as Date)).toEqual([2099, 12, 31]);
  });
  it("reads 28/11/26 once, as 28 November 2026 and nothing else", () => {
    const found = findDates("Bill Date 28/11/26 Due 12-12-26");
    expect(found.map(ymd)).toEqual([
      [2026, 11, 28],
      [2026, 12, 12],
    ]);
  });
  it("does not read a two-digit year out of a four-digit year", () => {
    expect(findDates("28/11/2026").map(ymd)).toEqual([[2026, 11, 28]]);
    expect(findDates("28-Nov-2026").map(ymd)).toEqual([[2026, 11, 28]]);
  });
  it("does not double count a full date as a month-year", () => {
    expect(findDates("12 Mar 2026")).toHaveLength(1);
  });
  it("returns nothing for plain text", () => {
    expect(findDates("no dates here")).toEqual([]);
  });
});

describe("latestDate", () => {
  it("picks the maximum", () => {
    const d = latestDate("01/01/2026 and 15/10/2026 and 2026-03-03");
    expect(d && ymd(d)).toEqual([2026, 10, 15]);
  });
  it("is null without dates", () => {
    expect(latestDate("nothing")).toBeNull();
  });
});
