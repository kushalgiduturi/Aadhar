import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NoticeBanner } from "@/components/layout/notice-banner";

describe("NoticeBanner", () => {
  it("shows the notice as a note with no way to dismiss it", () => {
    render(<NoticeBanner text="Academic prototype." />);
    expect(screen.getByRole("note")).toHaveTextContent("Academic prototype.");
    expect(screen.queryByRole("button")).toBeNull();
  });
});
