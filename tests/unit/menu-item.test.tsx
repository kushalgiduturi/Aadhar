import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { MenuItem } from "@/components/aadhaar/menu-item";

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const labels = {
  comingSoonLabel: "Coming Soon",
  officialLinkLabel: "Go to official UIDAI",
  newTabLabel: "(opens in new tab)",
  inPersonLabel: "Requires in-person visit",
};

describe("MenuItem", () => {
  it("renders the active item as one internal link", () => {
    render(<MenuItem item={{ id: "update-address", href: "/services/aadhaar/update-address" }} label="Update Address" {...labels} />);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "/services/aadhaar/update-address");
    expect(links[0]).toHaveAccessibleName("Update Address");
    expect(screen.queryByText("Coming Soon")).not.toBeInTheDocument();
  });

  it("renders a disabled item with a separate, uniquely named official link", () => {
    const { container } = render(
      <MenuItem
        item={{ id: "update-biometrics", officialUrl: "https://uidai.gov.in/", inPerson: true }}
        label="Update Biometrics"
        {...labels}
      />,
    );
    expect(screen.getByText("Coming Soon")).toBeVisible();
    expect(screen.getByText("Requires in-person visit")).toBeVisible();

    const disabled = container.querySelector('[aria-disabled="true"]')!;
    expect(disabled).toHaveTextContent("Update Biometrics");
    expect(disabled.querySelector("a")).toBeNull();

    const link = screen.getByRole("link");
    expect(link).toHaveAccessibleName("Go to official UIDAI: Update Biometrics (opens in new tab)");
    expect(link).toHaveAttribute("href", "https://uidai.gov.in/");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(disabled.contains(link)).toBe(false);
  });

  it("hides every icon from assistive tech", () => {
    const { container } = render(
      <MenuItem item={{ id: "update-email", officialUrl: "https://uidai.gov.in/" }} label="Update Email" {...labels} />,
    );
    const svgs = container.querySelectorAll("svg");
    expect(svgs.length).toBeGreaterThan(0);
    for (const svg of svgs) expect(svg).toHaveAttribute("aria-hidden", "true");
  });
});
