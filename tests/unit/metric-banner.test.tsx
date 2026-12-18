import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MetricBanner } from "@/components/schemes/metric-banner";

describe("MetricBanner", () => {
  it("shows the total and the as-of note for live counts", () => {
    render(<MetricBanner totalLabel="Total Schemes" total="5,272" note="as of 18 Dec 2026" />);
    expect(screen.getByText("Total Schemes")).toBeInTheDocument();
    expect(screen.getByText("5,272")).toBeInTheDocument();
    expect(screen.getByText("as of 18 Dec 2026")).toBeInTheDocument();
  });

  it("does not claim a date when counts are approximate", () => {
    const { container } = render(
      <MetricBanner totalLabel="Total Schemes" total="5,272" note="Approximate counts from myScheme" />,
    );
    expect(container).toHaveTextContent("Approximate counts from myScheme");
    expect(container).not.toHaveTextContent("as of");
  });
});
