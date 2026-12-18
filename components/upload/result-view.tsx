"use client";

import { CircleAlert, CircleCheck, CircleMinus, CircleX } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, type Ref } from "react";
import { ExternalLink } from "@/components/ui/external-link";
import { isPoaId } from "@/data/poa";
import type { CheckResult } from "@/lib/validation/types";
import { cn } from "@/lib/utils";

export const UIDAI_PORTAL = "https://myaadhaar.uidai.gov.in";

type ResultViewProps = {
  results: CheckResult[];
  onReupload: () => void;
  headingRef: Ref<HTMLHeadingElement>;
};

const STATUS_ICON = { pass: CircleCheck, fail: CircleX, skipped: CircleMinus } as const;

/** Translated reason for one result; a document type id in the params becomes its translated name. */
function useReason() {
  const t = useTranslations("upload");
  return (r: CheckResult) => {
    const params = { ...r.params };
    if (typeof params.type === "string" && isPoaId(params.type)) params.type = t(`docTypes.${params.type}`);
    return t(`reasons.${r.reasonKey}`, params);
  };
}

export function ResultView({ results, onReupload, headingRef }: ResultViewProps) {
  const t = useTranslations("upload");
  const common = useTranslations("common");
  const reason = useReason();
  const uid = useId();
  const failed = results.filter((r) => r.status === "fail");
  const passed = failed.length === 0;
  const headingId = `${uid}-heading`;

  return (
    <div className="flex flex-col gap-6">
      <section
        aria-labelledby={headingId}
        aria-live="polite"
        className={cn(
          "flex flex-col gap-3 rounded-card border-2 p-6",
          passed ? "border-success bg-success-bg" : "border-danger bg-danger-bg",
        )}
      >
        <h2 ref={headingRef} id={headingId} tabIndex={-1} className={cn("flex items-center gap-2 text-2xl font-bold", passed ? "text-success" : "text-danger")}>
          {passed ? <CircleCheck aria-hidden="true" className="size-7 shrink-0" /> : <CircleAlert aria-hidden="true" className="size-7 shrink-0" />}
          {passed ? t("result.passHeading") : t("result.failHeading")}
        </h2>
        {passed ? (
          <>
            <p className="text-base text-ink">{t("result.passText")}</p>
            <p className="text-base text-ink">{t("result.nextSteps")}</p>
            <div>
              <ExternalLink
                href={UIDAI_PORTAL}
                newTabLabel={common("newTab")}
                className="rounded-control bg-success px-5 py-2.5 font-semibold text-white hover:no-underline"
              >
                {t("result.continue")}
              </ExternalLink>
            </div>
          </>
        ) : (
          <>
            <p className="text-base text-ink">{t("result.failIntro")}</p>
            <ul className="flex list-disc flex-col gap-2 pl-5 text-base text-ink">
              {failed.map((r) => (
                <li key={r.id}>
                  <span className="font-semibold">{t(`checks.${r.id}`)}:</span> {reason(r)}
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="text-sm font-semibold text-ink">{t("result.simulated")}</p>
      </section>

      {!passed && (
        <div>
          <button
            type="button"
            onClick={onReupload}
            className="rounded-control bg-brand-700 px-5 py-2.5 font-semibold text-white hover:bg-brand-900"
          >
            {t("result.reupload")}
          </button>
        </div>
      )}

      <section aria-labelledby={`${uid}-all`} className="flex flex-col gap-3">
        <h3 id={`${uid}-all`} className="text-lg font-bold text-brand-900">
          {t("result.allChecks")}
        </h3>
        <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface">
          {results.map((r) => {
            const Icon = STATUS_ICON[r.status];
            return (
              <li key={r.id} className="flex items-start gap-3 px-4 py-3">
                <Icon
                  aria-hidden="true"
                  className={cn(
                    "mt-0.5 size-5 shrink-0",
                    r.status === "pass" && "text-success",
                    r.status === "fail" && "text-danger",
                    r.status === "skipped" && "text-ink-muted",
                  )}
                />
                <span className="flex flex-col">
                  <span className="font-semibold text-ink">
                    {t(`checks.${r.id}`)} <span className="font-normal text-ink-muted">({t(`result.status.${r.status}`)})</span>
                  </span>
                  <span className="text-sm text-ink-muted">{reason(r)}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
