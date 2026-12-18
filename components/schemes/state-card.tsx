import { ChevronRight, MapPin } from "lucide-react";
import { Link } from "@/i18n/navigation";

type StateCardProps = {
  href: string;
  name: string;
  countLabel: string;
};

export function StateCard({ href, name, countLabel }: StateCardProps) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-card border border-line bg-surface p-5 shadow-card transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-card-hover motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-control bg-brand-50 text-brand-700">
        <MapPin className="size-5" />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-lg font-bold text-brand-900">{name}</span>
        <span className="text-sm text-ink-muted">{countLabel}</span>
      </span>
      <ChevronRight aria-hidden="true" className="ml-auto size-5 text-brand-700" />
    </Link>
  );
}
