import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";

describe("Breadcrumbs", () => {
  it("links every item except the current page", () => {
    render(
      <Breadcrumbs
        ariaLabel="Breadcrumb"
        items={[
          { label: "Home", href: "/en" },
          { label: "Services", href: "/en/services" },
          { label: "Aadhaar" },
        ]}
      />,
    );
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(nav).getAllByRole("link")).toHaveLength(2);
    const current = within(nav).getByText("Aadhaar");
    expect(current).toHaveAttribute("aria-current", "page");
    expect(current.closest("a")).toBeNull();
  });
});
