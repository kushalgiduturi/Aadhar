import { Info } from "lucide-react";

export function NoticeBanner({ text }: { text: string }) {
  return (
    <div role="note" className="border-l-4 border-warning bg-warning-bg">
      <div className="mx-auto flex w-full max-w-[1200px] items-start gap-2 px-4 py-2 text-sm text-ink md:px-8">
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
        <p>{text}</p>
      </div>
    </div>
  );
}
