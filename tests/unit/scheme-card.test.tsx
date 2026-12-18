import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SchemeCard } from "@/components/schemes/scheme-card";
import type { Scheme, TagKey } from "@/lib/data/schemes-schema";

const scheme: Scheme = {
  title: "Rythu Bima Scheme",
  ministry: "Government of Telangana",
  summary: "Insurance for farmer families.",
  tags: ["farmers", "financial-support"],
  url: "https://www.myscheme.gov.in/schemes/rythu-bima",
};
const tagLabels = { farmers: "Farmers", "financial-support": "Financial support" } as Record<TagKey, string>;
const base = { scheme, tagLabels, ctaLabel: "Check Details & Apply", newTabLabel: "(opens in new tab)" };

describe("SchemeCard", () => {
  it("links the CTA to the myScheme page in a new tab", () => {
    render(<SchemeCard {...base} />);
    const cta = screen.getByRole("link", { name: /Check Details & Apply/ });
    expect(cta).toHaveAttribute("href", scheme.url);
    expect(cta).toHaveAttribute("target", "_blank");
    expect(cta).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("renders one chip per tag with its label", () => {
    render(<SchemeCard {...base} />);
    const items = screen.getAllByRole("listitem");
    expect(items.map((i) => i.textContent)).toEqual(["Farmers", "Financial support"]);
  });

  it("shows the borrowed label only when given", () => {
    const { rerender } = render(<SchemeCard {...base} />);
    expect(screen.queryByText("Telangana scheme")).not.toBeInTheDocument();
    rerender(<SchemeCard {...base} borrowedLabel="Telangana scheme" />);
    expect(screen.getByText("Telangana scheme")).toBeInTheDocument();
  });

  it("marks the scheme text as English when asked", () => {
    render(<SchemeCard {...base} contentLang="en" />);
    expect(screen.getByRole("heading", { name: scheme.title }).closest("[lang]")).toHaveAttribute("lang", "en");
  });
});
