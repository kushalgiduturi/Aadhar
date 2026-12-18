"use client";

import { Check, Circle, LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Ref } from "react";
import type { Stage } from "@/lib/validation/adapters/extract-facts";
import { cn } from "@/lib/utils";

export const STAGES: readonly Stage[] = ["format", "legibility", "text", "name", "signature"];

type ProgressStagesProps = { stage: Stage; headingRef: Ref<HTMLHeadingElement> };

/** The five stages the reader reports. Earlier stages show as done, the current one spins (unless motion is reduced). */
export function ProgressStages({ stage, headingRef }: ProgressStagesProps) {
  const t = useTranslations("upload.progress");
  const current = STAGES.indexOf(stage);

  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <h2 ref={headingRef} tabIndex={-1} className="text-2xl font-bold text-brand-900">
        {t("heading")}
      </h2>
      <p className="text-sm text-ink-muted">{t("hint")}</p>
      <ol className="flex flex-col gap-3" aria-live="polite">
        {STAGES.map((s, i) => {
          const state = i < current ? "done" : i === current ? "current" : "pending";
          const Icon = state === "done" ? Check : state === "current" ? LoaderCircle : Circle;
          return (
            <li key={s} className={cn("flex items-center gap-3", state === "pending" ? "text-ink-muted" : "text-ink")}>
              <Icon
                aria-hidden="true"
                className={cn(
                  "size-5 shrink-0",
                  state === "done" && "text-success",
                  state === "current" && "text-brand-700 motion-safe:animate-spin",
                )}
              />
              <span className={cn(state === "current" && "font-semibold")}>{t(`stages.${s}`)}</span>
              <span className="sr-only">({t(`status.${state}`)})</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
