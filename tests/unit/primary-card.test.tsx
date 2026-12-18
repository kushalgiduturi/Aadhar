import { render, screen } from "@testing-library/react";
import { Landmark } from "lucide-react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { PrimaryCard } from "@/components/landing/primary-card";
import { roundDownToThousand } from "@/lib/format";

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

describe("PrimaryCard", () => {
  it("has a level-2 heading and a CTA link named by its text", () => {
    const { container } = render(
      <PrimaryCard href="/schemes" title="Government Schemes" body="Explore schemes." cta="Explore Schemes" icon={Landmark} />,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Government Schemes" })).toBeInTheDocument();
    const link = screen.getByRole("link");
    expect(link).toHaveAccessibleName("Explore Schemes");
    expect(link).toHaveAttribute("href", "/schemes");
    for (const svg of container.querySelectorAll("svg")) expect(svg).toHaveAttribute("aria-hidden", "true");
  });
});

describe("roundDownToThousand", () => {
  it.each([
    [5272, 5000],
    [5000, 5000],
    [999, 0],
  ])("%i -> %i", (n, expected) => {
    expect(roundDownToThousand(n)).toBe(expected);
  });
});
