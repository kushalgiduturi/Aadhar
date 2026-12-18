import { ExternalLink } from "@/components/ui/external-link";
import { Link } from "@/i18n/navigation";
import type { SearchDoc } from "@/lib/search/types";

const linkClass = "font-semibold text-brand-700";

export function SearchResultItem({ doc, newTabLabel }: { doc: SearchDoc; newTabLabel: string }) {
  return (
    <li className="flex flex-col gap-0.5 px-4 py-3">
      {doc.external ? (
        <ExternalLink href={doc.href} newTabLabel={newTabLabel} className={linkClass}>
          {doc.title}
        </ExternalLink>
      ) : (
        <Link href={doc.href} className={`${linkClass} underline-offset-2 hover:underline`}>
          {doc.title}
        </Link>
      )}
      {doc.context && <span className="text-sm text-ink-muted">{doc.context}</span>}
    </li>
  );
}
