import { ExternalLink } from "@/components/ui/external-link";
import type { Scheme, TagKey } from "@/lib/data/schemes-schema";

type SchemeCardProps = {
  scheme: Scheme;
  tagLabels: Record<TagKey, string>;
  ctaLabel: string;
  newTabLabel: string;
  borrowedLabel?: string;
  contentLang?: "en";
};

export function SchemeCard({ scheme, tagLabels, ctaLabel, newTabLabel, borrowedLabel, contentLang }: SchemeCardProps) {
  return (
    <article
      data-tags={scheme.tags.join(" ")}
      className="flex h-full flex-col gap-3 rounded-card border border-line bg-surface p-5 shadow-card"
    >
      {borrowedLabel && (
        <p className="w-fit rounded-chip bg-warning-bg px-2 py-0.5 text-xs font-semibold text-warning">
          {borrowedLabel}
        </p>
      )}
      <div lang={contentLang} className="flex flex-col gap-1">
        <h3 className="text-lg font-bold leading-snug break-words text-brand-900">{scheme.title}</h3>
        <p className="text-sm break-words text-ink-muted">{scheme.ministry}</p>
        <p data-part="summary" className="text-base text-ink">{scheme.summary}</p>
      </div>
      <ul className="flex flex-wrap gap-1.5">
        {scheme.tags.map((tag) => (
          <li key={tag} className="rounded-chip bg-brand-100 px-2 py-0.5 text-xs font-semibold text-brand-900">
            {tagLabels[tag]}
          </li>
        ))}
      </ul>
      <ExternalLink
        href={scheme.url}
        newTabLabel={newTabLabel}
        className="mt-auto w-fit rounded-control bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-900"
      >
        {ctaLabel}
      </ExternalLink>
    </article>
  );
}
