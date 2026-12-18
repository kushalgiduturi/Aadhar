import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type MenuGroupProps = {
  id: string;
  title: string;
  highlight: boolean;
  children: ReactNode;
};

export function MenuGroup({ id, title, highlight, children }: MenuGroupProps) {
  const headingId = `group-${id}`;
  return (
    <section
      aria-labelledby={headingId}
      data-highlight={highlight ? "true" : undefined}
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-card border p-4",
        highlight ? "border-brand-100 border-t-4 border-t-brand-700 bg-brand-50" : "border-line bg-surface",
      )}
    >
      <h2 id={headingId} className="text-lg font-bold text-brand-900">
        {title}
      </h2>
      <ul className="flex flex-col gap-1">{children}</ul>
    </section>
  );
}
