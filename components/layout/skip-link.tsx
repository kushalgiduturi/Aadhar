export function SkipLink({ label }: { label: string }) {
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-brand-700 focus:px-4 focus:py-2 focus:font-semibold focus:text-white"
    >
      {label}
    </a>
  );
}
