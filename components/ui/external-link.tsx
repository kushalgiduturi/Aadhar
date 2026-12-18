import { ExternalLink as ExternalLinkIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type ExternalLinkProps = {
  href: string;
  children: ReactNode;
  newTabLabel: string;
  className?: string;
  /** Full accessible name when the visible text needs context; must start with the visible text. */
  ariaLabel?: string;
};

export function ExternalLink({ href, children, newTabLabel, className, ariaLabel }: ExternalLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ariaLabel}
      className={cn("inline-flex items-center gap-1 underline-offset-2 hover:underline", className)}
    >
      {children}
      <ExternalLinkIcon aria-hidden="true" className="size-3.5 shrink-0" />
      {" "}
      <span className="sr-only">{newTabLabel}</span>
    </a>
  );
}
