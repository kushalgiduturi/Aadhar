import { ArrowRight, type LucideIcon } from "lucide-react";
import { Link } from "@/i18n/navigation";

type PrimaryCardProps = {
  href: string;
  title: string;
  body: string;
  cta: string;
  icon: LucideIcon;
};

export function PrimaryCard({ href, title, body, cta, icon: Icon }: PrimaryCardProps) {
  return (
    <section className="flex h-full flex-col gap-4 rounded-card border border-line bg-surface p-6 shadow-card">
      <span aria-hidden="true" className="grid size-12 place-items-center rounded-control bg-brand-50 text-brand-700">
        <Icon aria-hidden="true" className="size-6" />
      </span>
      <h2 className="text-2xl font-bold text-brand-900">{title}</h2>
      <p className="text-base text-ink">{body}</p>
      <Link
        href={href}
        className="mt-auto inline-flex w-full items-center justify-center gap-2 rounded-control bg-brand-700 px-4 py-3 text-base font-semibold text-white hover:bg-brand-900"
      >
        {cta}
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </section>
  );
}
