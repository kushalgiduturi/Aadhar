import { render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FilePreview } from "@/components/upload/file-preview";
import en from "@/messages/en.json";

const createObjectURL = vi.fn(() => "blob:preview");
const revokeObjectURL = vi.fn();
const file = () => new File([Uint8Array.from([1, 2, 3])], "bill.png", { type: "image/png" });
const wrap = (f: File) => (
  <NextIntlClientProvider locale="en" messages={en} timeZone="Asia/Kolkata">
    <FilePreview file={f} />
  </NextIntlClientProvider>
);

beforeEach(() => {
  createObjectURL.mockClear();
  revokeObjectURL.mockClear();
  URL.createObjectURL = createObjectURL;
  URL.revokeObjectURL = revokeObjectURL;
});

describe("FilePreview image", () => {
  it("renders no <img> before the object URL exists", () => {
    expect(renderToString(wrap(file()))).not.toContain("<img");
  });

  it("renders the <img> with its src once the URL exists, and revokes it on unmount", () => {
    const { container, unmount } = render(wrap(file()));
    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img).toHaveAttribute("src", "blob:preview");
    unmount();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:preview");
  });
});
