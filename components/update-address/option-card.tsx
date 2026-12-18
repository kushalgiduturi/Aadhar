import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type OptionCardProps = {
  title: string;
  body: string;
  /** Present on the active card only: the call-to-action label and its target. */
  cta?: { label: string; href: string };
};

/** One way to update the address. Without `cta` the card is dimmed and inert. */
export function OptionCard({ title, body, cta }: OptionCardProps) {
  const disabled = !cta;
  return (
    <div
      aria-disabled={disabled ? "true" : undefined}
      className={cn(
        "flex h-full min-w-0 flex-col gap-3 rounded-card border p-6",
        disabled ? "border-line bg-surface opacity-60" : "border-brand-700 border-t-4 bg-surface shadow-card",
      )}
    >
      <h3 className={cn("text-xl font-bold break-words", disabled ? "text-ink" : "text-brand-900")}>{title}</h3>
      <p className="text-base text-ink">{body}</p>
      {cta && (
        <Link
          href={cta.href}
          className="mt-auto inline-flex w-fit items-center justify-center gap-2 rounded-control bg-brand-700 px-5 py-3 text-base font-semibold text-white hover:bg-brand-900"
        >
          {cta.label}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      )}
    </div>
  );
}
