import { Link } from "@/i18n/navigation";
import type { Service } from "@/lib/data/services-schema";
import { cn } from "@/lib/utils";

type ServiceCardProps = {
  service: Service;
  categoryLabel: string;
  comingSoonLabel: string;
  comingSoonDescription: string;
  contentLang?: "en";
};

export function ServiceCard({ service, categoryLabel, comingSoonLabel, comingSoonDescription, contentLang }: ServiceCardProps) {
  const enabled = Boolean(service.href);
  const body = (
    <>
      <span
        aria-hidden="true"
        className={cn(
          "grid size-16 shrink-0 place-items-center rounded-card text-xl font-bold",
          enabled ? "bg-brand-700 text-white" : "bg-line/50 text-ink-muted",
        )}
      >
        {service.monogram}
      </span>
      <span
        data-part="name"
        lang={contentLang}
        title={service.name}
        className={cn("line-clamp-2 text-center text-sm font-semibold", enabled ? "text-ink" : "text-ink-disabled")}
      >
        {service.name}
      </span>
      <span className="mt-auto flex w-full min-w-0 flex-col items-center gap-1">
        {!enabled && (
          <span className="rounded-chip border border-warning px-2 py-0.5 text-xs font-semibold text-warning">
            {comingSoonLabel}
          </span>
        )}
        <span title={categoryLabel} className="max-w-full truncate rounded-full bg-brand-50 px-2.5 py-0.5 text-xs text-brand-900">
          {categoryLabel}
        </span>
      </span>
    </>
  );
  const base = "flex h-full flex-col items-center gap-3 rounded-card p-4";

  if (service.href) {
    return (
      <Link
        href={service.href}
        className={cn(
          base,
          "border-2 border-brand-700 bg-surface shadow-card transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-card-hover motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        )}
      >
        {body}
      </Link>
    );
  }

  return (
    <div aria-disabled="true" title={comingSoonDescription} className={cn(base, "border border-dashed border-line bg-canvas")}>
      {body}
      <span className="sr-only">{comingSoonDescription}</span>
    </div>
  );
}
