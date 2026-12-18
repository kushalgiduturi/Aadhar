import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { ServiceCard } from "@/components/services/service-card";
import type { Service } from "@/lib/data/services-schema";

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const aadhaar: Service = { id: "aadhaar", name: "Aadhaar", monogram: "AA", href: "/services/aadhaar" };
const digipin: Service = { id: "digipin", name: "DIGIPIN", monogram: "DI" };
const labels = {
  categoryLabel: "Utility & Bill Payments",
  comingSoonLabel: "Coming Soon",
  comingSoonDescription: "Coming soon. This service is not available in the prototype.",
};

describe("ServiceCard", () => {
  it("renders the enabled service as one link", () => {
    render(<ServiceCard service={aadhaar} {...labels} />);
    expect(screen.getByRole("link", { name: /Aadhaar/ })).toHaveAttribute("href", "/services/aadhaar");
    expect(screen.queryByText("Coming Soon")).not.toBeInTheDocument();
  });

  it("renders a disabled service that cannot be focused", async () => {
    const { container } = render(<ServiceCard service={digipin} {...labels} />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    const card = container.querySelector('[aria-disabled="true"]');
    expect(card).not.toBeNull();
    expect(card).toHaveAttribute("title", labels.comingSoonDescription);
    expect(screen.getByText("Coming Soon")).toBeVisible();
    expect(screen.getByText(labels.comingSoonDescription)).toHaveClass("sr-only");
    await userEvent.tab();
    expect(document.activeElement).toBe(document.body);
  });

  it.each([aadhaar, digipin])("shows the category chip, hides the monogram and marks the name English (%s)", (service) => {
    const { container } = render(<ServiceCard service={service} {...labels} contentLang="en" />);
    expect(screen.getByText(labels.categoryLabel)).toBeInTheDocument();
    expect(screen.getByText(service.name)).toHaveAttribute("lang", "en");
    expect(container.querySelector('[aria-hidden="true"]')).toHaveTextContent(service.monogram);
  });
});
