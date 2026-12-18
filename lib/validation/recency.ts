const MONTHS = [
  "jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec",
];

function monthIndex(name: string): number {
  return MONTHS.indexOf(name.slice(0, 3).toLowerCase());
}

function make(y: number, m: number, d: number): Date | null {
  if (m < 1 || m > 12 || d < 1) return null;
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date : null;
}

const MON = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";

type Rule = { re: RegExp; build: (g: string[]) => Date | null };

const n = (s: string | undefined): number => Number(s);
const mon = (s: string | undefined): number => monthIndex(s ?? "") + 1;

// Most specific first. Each match is blanked so a later rule cannot count it again.
const RULES: Rule[] = [
  { re: /(?<!\d)(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)/g, build: (g) => make(n(g[1]), n(g[2]), n(g[3])) },
  { re: /(?<!\d)(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?!\d)/g, build: (g) => make(n(g[3]), n(g[2]), n(g[1])) },
  {
    re: new RegExp(`(?<!\\d)(\\d{1,2})(?:st|nd|rd|th)?\\s+${MON}\\.?,?\\s+(\\d{4})(?!\\d)`, "gi"),
    build: (g) => make(n(g[3]), mon(g[2]), n(g[1])),
  },
  {
    re: new RegExp(`\\b${MON}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})(?!\\d)`, "gi"),
    build: (g) => make(n(g[3]), mon(g[1]), n(g[2])),
  },
  {
    re: new RegExp(`\\b${MON}\\.?,?\\s+(\\d{4})(?!\\d)`, "gi"),
    build: (g) => make(n(g[2]), mon(g[1]), 1),
  },
];

export function findDates(text: string): Date[] {
  let rest = text;
  const out: Date[] = [];
  for (const { re, build } of RULES) {
    rest = rest.replace(re, (...args) => {
      const groups = args.slice(0, -2) as string[];
      const d = build(groups);
      if (d) out.push(d);
      return " ".repeat((groups[0] ?? "").length);
    });
  }
  return out;
}

export function latestDate(text: string): Date | null {
  const dates = findDates(text);
  if (dates.length === 0) return null;
  return dates.reduce((a, b) => (b > a ? b : a), dates[0] as Date);
}
