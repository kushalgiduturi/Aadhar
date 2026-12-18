import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { GlobalSearch, type SearchLabels } from "@/components/landing/global-search";
import { STATE_SLUGS, type StateSlug } from "@/lib/data/schemes-schema";
import { CATEGORY_SLUGS, type CategorySlug } from "@/lib/data/services-schema";
import { buildDocs } from "@/lib/search/build-docs";

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const categoryNames = Object.fromEntries(CATEGORY_SLUGS.map((s) => [s, `Category ${s.replace(/-/g, " ")}`])) as Record<
  CategorySlug,
  string
>;
const states = Object.fromEntries(STATE_SLUGS.map((s) => [s, s])) as Record<StateSlug, string>;
const docs = buildDocs({ categoryNames, schemeContext: { central: "Central", states } });

const labels: SearchLabels = {
  placeholder: "Search for government schemes and services",
  inputLabel: "Search schemes and services",
  idleHint: "Type at least 2 characters to search.",
  noResults: "No results found. Try a different word.",
  resultCount: "{count, plural, one {# result} other {# results}}",
  groupSchemes: "Schemes",
  groupServices: "Services",
  groupCategories: "Categories",
  newTab: "(opens in new tab)",
  clear: "Clear search",
};

const setup = () => {
  const user = userEvent.setup();
  render(<GlobalSearch docs={docs} labels={labels} locale="en" />);
  return { user, input: screen.getByRole("searchbox", { name: labels.inputLabel }) };
};

describe("GlobalSearch", () => {
  it("labels the input and shows the placeholder", () => {
    const { input } = setup();
    expect(input).toHaveAttribute("placeholder", labels.placeholder);
    expect(screen.getByRole("search")).toBeInTheDocument();
  });

  it("lists an internal Aadhaar service link under Services", async () => {
    const { user, input } = setup();
    await user.type(input, "aadhaar");
    expect(screen.getByRole("heading", { name: "Services" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Aadhaar" })).toHaveAttribute("href", "/services/aadhaar");
  });

  it("opens scheme results in a new tab safely with the new-tab label", async () => {
    const { user, input } = setup();
    await user.type(input, "Moovalur");
    const link = screen.getByRole("link", { name: /Moovalur/ });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveTextContent(labels.newTab);
  });

  it("announces no results in a status region", async () => {
    const { user, input } = setup();
    await user.type(input, "zzzzqq");
    expect(screen.getByRole("status")).toHaveTextContent(labels.noResults);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("shows the idle hint for one character, spaces and regex characters", async () => {
    const { user, input } = setup();
    for (const q of ["a", "   ", "(", "[[", "\\"]) {
      await user.clear(input);
      await user.type(input, q);
      expect(screen.getByRole("status")).toHaveTextContent(labels.idleHint);
      expect(screen.getByRole("status")).not.toHaveTextContent(labels.noResults);
    }
  });

  it("shows the idle hint for a multi-character punctuation-only query", async () => {
    const { user, input } = setup();
    // user-event treats "[" and "{" as key descriptors, so they are doubled to type literally.
    await user.type(input, "(([[--{{");
    expect(input).toHaveValue("(([--{");
    expect(screen.getByRole("status")).toHaveTextContent(labels.idleHint);
    expect(screen.getByRole("status")).not.toHaveTextContent(labels.noResults);
  });

  it("clears on Escape and keeps focus on the input", async () => {
    const { user, input } = setup();
    await user.type(input, "aadhaar");
    await user.keyboard("{Escape}");
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("announces a pluralised result count that is not hard-coded", async () => {
    const { user, input } = setup();
    await user.type(input, "aadhaar");
    const status = screen.getByRole("status");
    const shown = screen.getAllByRole("link").length;
    expect(status).toHaveTextContent(new RegExp(`^${shown} results?$`));
  });
});
