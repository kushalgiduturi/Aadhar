type MetricBannerProps = {
  totalLabel: string;
  total: string;
  note: string;
};

export function MetricBanner({ totalLabel, total, note }: MetricBannerProps) {
  return (
    <section
      aria-label={totalLabel}
      className="rounded-card bg-brand-900 px-6 py-5 text-white shadow-card"
    >
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-100">{totalLabel}</p>
      <p className="mt-1 text-4xl font-bold tabular-nums">{total}</p>
      <p className="mt-1 text-sm text-brand-100">{note}</p>
    </section>
  );
}
