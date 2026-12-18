import type { ReactNode } from "react";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/ui/breadcrumbs";

type PageShellProps = {
  breadcrumbs: BreadcrumbItem[];
  breadcrumbLabel: string;
  heading: string;
  intro?: ReactNode;
  children: ReactNode;
};

export function PageShell({ breadcrumbs, breadcrumbLabel, heading, intro, children }: PageShellProps) {
  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 py-8 md:px-8">
      <Breadcrumbs items={breadcrumbs} ariaLabel={breadcrumbLabel} />
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-brand-900">{heading}</h1>
        {intro}
      </div>
      {children}
    </div>
  );
}
