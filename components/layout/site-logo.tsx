/** Own civic monogram. Deliberately not based on any official emblem or logo. */
export function SiteLogo() {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" className="size-10 shrink-0" focusable="false">
      <rect width="40" height="40" rx="10" className="fill-brand-700" />
      <path d="M8 30h24" className="stroke-saffron" strokeWidth="2.5" strokeLinecap="round" />
      <text
        x="20"
        y="24"
        textAnchor="middle"
        className="fill-white"
        fontSize="15"
        fontWeight="700"
        fontFamily="var(--font-latin), sans-serif"
      >
        CS
      </text>
    </svg>
  );
}
