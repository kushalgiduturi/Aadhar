/**
 * One-off gatherer for public myScheme pages (robots.txt allows "/").
 * Reads rendered pages only, one at a time with a polite delay. No private APIs.
 *
 *   npm run fetch:schemes -- counts
 *   npm run fetch:schemes -- candidates <state-slug|central>
 *   npm run fetch:schemes -- verify
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium, type Page } from "@playwright/test";
import { STATE_SLUGS, type StateSlug } from "../lib/data/schemes-schema";
import { MYSCHEME_STATE_NAMES, normalizeTitle, parseFoundCount } from "./lib/parse";

const BASE = "https://www.myscheme.gov.in";
const OUT = path.join(process.cwd(), "scripts", ".out");
const DATA = path.join(process.cwd(), "data", "schemes");
const DELAY_MS = 1500;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function isStateSlug(s: string): s is StateSlug {
  return (STATE_SLUGS as readonly string[]).includes(s);
}

async function open(page: Page, url: string) {
  await sleep(DELAY_MS);
  return page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
}

async function readCount(page: Page): Promise<number | null> {
  try {
    await page.locator("main").getByText(/(We found|Total) [\d,]+ schemes/).first().waitFor({ timeout: 20_000 });
    return parseFoundCount(await page.locator("main").innerText());
  } catch {
    return null;
  }
}

async function clickTab(page: Page, label: string) {
  await page.locator("main span", { hasText: new RegExp(`^${label.replace("/", "\\/")}$`) }).first().click();
  await sleep(DELAY_MS * 2);
}

type Candidate = { title: string; href: string; description: string; tags: string[] };

async function readCards(page: Page): Promise<Candidate[]> {
  await page.locator('main h2[id^="scheme-name-"]').first().waitFor({ timeout: 20_000 });
  return page.$$eval('main h2[id^="scheme-name-"]', (headings) =>
    headings.map((h) => {
      const card = h.closest("div.flex.flex-col")?.parentElement?.parentElement ?? h.parentElement!;
      const a = h.querySelector("a")!;
      return {
        title: a.textContent?.trim() ?? "",
        href: new URL(a.getAttribute("href") ?? "", location.origin).toString(),
        description: card.querySelector('[aria-label^="Brief description"]')?.textContent?.trim() ?? "",
        tags: [...card.querySelectorAll('[aria-label^="Filter by tag:"]')].map((t) => t.getAttribute("title") ?? ""),
      };
    }),
  );
}

async function counts(page: Page) {
  const result: Record<string, number | null> = {};
  for (const slug of STATE_SLUGS) {
    await open(page, `${BASE}/search/state/${encodeURIComponent(MYSCHEME_STATE_NAMES[slug])}`);
    result[slug] = await readCount(page);
    console.log(`${slug}: ${result[slug] ?? "FAILED"}`);
  }
  await open(page, `${BASE}/search`);
  for (const [key, label] of [
    ["central", "Central Schemes"],
    ["state", "State/UT Schemes"],
    ["total", "All Schemes"],
  ] as const) {
    try {
      await clickTab(page, label);
      result[key] = await readCount(page);
    } catch {
      result[key] = null;
    }
    console.log(`${key}: ${result[key] ?? "FAILED"}`);
  }
  writeFileSync(path.join(OUT, "counts.json"), JSON.stringify({ fetchedAt: today(), ...result }, null, 2));
}

async function candidates(page: Page, slug: string) {
  if (slug === "central") {
    await open(page, `${BASE}/search`);
    await clickTab(page, "Central Schemes");
  } else if (isStateSlug(slug)) {
    await open(page, `${BASE}/search/state/${encodeURIComponent(MYSCHEME_STATE_NAMES[slug])}`);
  } else {
    throw new Error(`unknown jurisdiction "${slug}"`);
  }
  const all: Candidate[] = [];
  for (let pageNo = 1; pageNo <= 4 && all.length < 40; pageNo++) {
    if (pageNo > 1) {
      const next = page.locator("main ul li", { hasText: new RegExp(`^${pageNo}$`) });
      if ((await next.count()) === 0) break;
      await next.first().click();
      await sleep(DELAY_MS * 2);
    }
    for (const c of await readCards(page)) if (!all.some((x) => x.href === c.href)) all.push(c);
  }
  writeFileSync(path.join(OUT, `candidates-${slug}.json`), JSON.stringify(all.slice(0, 40), null, 2));
  console.log(`${slug}: ${Math.min(all.length, 40)} candidates`);
}

async function verify(page: Page) {
  let failures = 0;
  const files = readdirSync(DATA).filter((f) => f.endsWith(".json") && f !== "meta.json");
  for (const file of files) {
    const data = JSON.parse(readFileSync(path.join(DATA, file), "utf8")) as {
      schemes: { title: string; url: string }[];
    };
    for (const s of data.schemes) {
      let ok = false;
      let detail = "";
      try {
        const res = await open(page, s.url);
        const status = res?.status() ?? 0;
        await page.locator("main h1").first().waitFor({ timeout: 20_000 });
        const h1 = normalizeTitle(await page.locator("main h1").first().innerText());
        const want = normalizeTitle(s.title);
        ok = status < 400 && h1.length > 0 && (h1.includes(want) || want.includes(h1));
        detail = ok ? "" : `status ${status}, h1 "${h1}"`;
      } catch (e) {
        detail = (e as Error).message.split("\n")[0] ?? "error";
      }
      if (!ok) failures++;
      console.log(`${ok ? "OK  " : "FAIL"} ${file.padEnd(22)} ${s.title}${detail ? `  (${detail})` : ""}`);
    }
  }
  console.log(failures === 0 ? "verify: all OK" : `verify: ${failures} FAILED`);
  return failures;
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

async function main() {
  const [command, arg] = process.argv.slice(2);
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  let exitCode = 0;
  try {
    if (command === "counts") await counts(page);
    else if (command === "candidates" && arg) await candidates(page, arg);
    else if (command === "verify") exitCode = (await verify(page)) > 0 ? 1 : 0;
    else {
      console.error("usage: fetch-schemes counts | candidates <slug|central> | verify");
      exitCode = 2;
    }
  } finally {
    await browser.close();
  }
  process.exit(exitCode);
}

void main();
