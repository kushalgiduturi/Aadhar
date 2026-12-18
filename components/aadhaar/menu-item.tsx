import { ExternalLink } from "@/components/ui/external-link";
import { Link } from "@/i18n/navigation";
import type { AadhaarItem } from "@/lib/data/aadhaar-schema";
import { ITEM_ICONS } from "./item-icons";

type MenuItemProps = {
  item: AadhaarItem;
  label: string;
  comingSoonLabel: string;
  officialLinkLabel: string;
  newTabLabel: string;
  inPersonLabel: string;
};

export function MenuItem({ item, label, comingSoonLabel, officialLinkLabel, newTabLabel, inPersonLabel }: MenuItemProps) {
  const Icon = ITEM_ICONS[item.id];

  if (item.href) {
    return (
      <Link
        href={item.href}
        className="flex items-start gap-3 rounded-control border-2 border-brand-700 bg-surface px-3 py-2 font-semibold text-brand-900 hover:bg-brand-50"
      >
        <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <span className="min-w-0 break-words">{label}</span>
      </Link>
    );
  }

  return (
    <div className="flex flex-col gap-1.5 rounded-control bg-surface px-3 py-2">
      <div aria-disabled="true" className="flex items-start gap-3 text-ink-disabled">
        <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <span className="flex min-w-0 flex-col gap-1">
          <span className="break-words">{label}</span>
          <span className="flex flex-wrap gap-1">
            <span className="rounded-chip border border-warning px-2 py-0.5 text-xs font-semibold text-warning">
              {comingSoonLabel}
            </span>
            {item.inPerson && (
              <span className="rounded-chip bg-warning-bg px-2 py-0.5 text-xs font-semibold text-warning">{inPersonLabel}</span>
            )}
          </span>
        </span>
      </div>
      <ExternalLink
        href={item.officialUrl!}
        newTabLabel={newTabLabel}
        ariaLabel={`${officialLinkLabel}: ${label} ${newTabLabel}`}
        className="ml-8 w-fit text-sm text-brand-700"
      >
        {officialLinkLabel}
      </ExternalLink>
    </div>
  );
}
