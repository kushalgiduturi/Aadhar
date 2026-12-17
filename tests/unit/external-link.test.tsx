import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ExternalLink } from "@/components/ui/external-link";

describe("ExternalLink", () => {
  it("opens in a new tab safely and announces it", () => {
    render(
      <ExternalLink href="https://www.myscheme.gov.in/search" newTabLabel="(opens in new tab)">
        myScheme
      </ExternalLink>,
    );
    const link = screen.getByRole("link", { name: /myScheme/ });
    expect(link).toHaveAttribute("href", "https://www.myscheme.gov.in/search");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveTextContent("(opens in new tab)");
  });
});
