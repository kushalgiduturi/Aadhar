import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

type StepperProps = {
  label: string;
  steps: string[];
  /** Index of the active step. */
  current: number;
  doneLabel: string;
};

export function Stepper({ label, steps, current, doneLabel }: StepperProps) {
  return (
    <ol aria-label={label} className="flex flex-wrap items-center gap-x-3 gap-y-2">
      {steps.map((step, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li
            key={step}
            aria-current={active ? "step" : undefined}
            className={cn(
              "flex items-center gap-2 text-sm font-semibold",
              active ? "text-brand-900" : done ? "text-success" : "text-ink-muted",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full border-2",
                active && "border-brand-700 bg-brand-700 text-white",
                done && "border-success bg-success text-white",
                !active && !done && "border-line bg-surface",
              )}
            >
              {done ? <Check className="size-4" /> : i + 1}
            </span>
            <span>{step}</span>
            {done && <span className="sr-only">({doneLabel})</span>}
            {i < steps.length - 1 && <span aria-hidden="true" className="h-0.5 w-6 bg-line md:w-10" />}
          </li>
        );
      })}
    </ol>
  );
}
