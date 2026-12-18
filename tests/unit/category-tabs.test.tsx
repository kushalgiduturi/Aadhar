import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CategoryTabs } from "@/components/services/category-tabs";
import { CATEGORY_SLUGS, type CategorySlug } from "@/lib/data/services-schema";
import en from "@/messages/en.json";

const tabs = CATEGORY_SLUGS.map((slug) => ({ slug, label: en.services.categories[slug] }));
const panels = Object.fromEntries(CATEGORY_SLUGS.map((s) => [s, <p key={s}>panel {s}</p>])) as Record<
  CategorySlug,
  React.ReactNode
>;
const scrollIntoView = vi.fn();

function Harness() {
  const [selected, setSelected] = useState<CategorySlug>("utility-bill-payments");
  return (
    <CategoryTabs
      tabs={tabs}
      selected={selected}
      onSelect={setSelected}
      label="Service categories"
      scrollLabels={{ left: "Scroll left", right: "Scroll right" }}
      panels={panels}
    />
  );
}

const selectedTab = () => screen.getAllByRole("tab").find((t) => t.getAttribute("aria-selected") === "true")!;

beforeEach(() => {
  scrollIntoView.mockClear();
  Element.prototype.scrollIntoView = scrollIntoView;
  window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
});

describe("CategoryTabs", () => {
  it("renders 15 tabs with one tab stop and linked panels", () => {
    render(<Harness />);
    const all = screen.getAllByRole("tab");
    expect(all).toHaveLength(15);
    expect(all.filter((t) => t.tabIndex === 0)).toEqual([selectedTab()]);
    expect(selectedTab()).toHaveTextContent("Utility & Bill Payments");
    for (const tab of all) {
      const panel = document.getElementById(tab.getAttribute("aria-controls") ?? "");
      expect(panel).toHaveAttribute("role", "tabpanel");
    }
    expect(screen.getByText("panel utility-bill-payments")).toBeVisible();
    expect(screen.getByText("panel transport")).not.toBeVisible();
  });

  it("moves and selects with arrow keys, Home and End, wrapping at the ends", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    selectedTab().focus();

    await user.keyboard("{ArrowRight}");
    expect(selectedTab()).toHaveTextContent("Mera Ration");
    expect(document.activeElement).toBe(selectedTab());
    expect(scrollIntoView).toHaveBeenCalled();

    await user.keyboard("{End}");
    expect(selectedTab()).toHaveTextContent("General Services");
    await user.keyboard("{ArrowRight}");
    expect(selectedTab()).toHaveTextContent("Utility & Bill Payments");
    await user.keyboard("{ArrowLeft}");
    expect(selectedTab()).toHaveTextContent("General Services");
    await user.keyboard("{Home}");
    expect(selectedTab()).toHaveTextContent("Utility & Bill Payments");
    expect(document.activeElement).toBe(selectedTab());
    expect(screen.getByText("panel utility-bill-payments")).toBeVisible();
  });

  it("keeps the scroll buttons out of the tab order and accessibility tree", () => {
    render(<Harness />);
    for (const name of ["Scroll left", "Scroll right"]) {
      const btn = document.querySelector(`button[data-scroll="${name === "Scroll left" ? "left" : "right"}"]`);
      expect(btn).toHaveAttribute("tabindex", "-1");
      expect(btn).toHaveAttribute("aria-hidden", "true");
    }
  });
});
