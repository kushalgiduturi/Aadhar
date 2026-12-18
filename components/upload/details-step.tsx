"use client";

import { useTranslations } from "next-intl";
import { useId, useState, type FormEvent, type Ref } from "react";
import { POA_TYPES, isPoaId, type PoaId } from "@/data/poa";

export type Details = { name: string; docType: PoaId | "" };

type DetailsStepProps = {
  value: Details;
  onChange: (value: Details) => void;
  onSubmit: () => void;
  headingRef: Ref<HTMLHeadingElement>;
};

const field =
  "w-full rounded-control border border-line bg-surface px-3 py-2 text-base text-ink aria-invalid:border-danger";

/** Step 1. Only a free-text name and a document type: never a number, OTP or any identifier. */
export function DetailsStep({ value, onChange, onSubmit, headingRef }: DetailsStepProps) {
  const t = useTranslations("upload");
  const uid = useId();
  const [errors, setErrors] = useState({ name: false, docType: false });
  const ids = { hint: `${uid}-hint`, nameError: `${uid}-name-error`, typeError: `${uid}-type-error` };

  function submit(event: FormEvent) {
    event.preventDefault();
    const next = { name: value.name.trim() === "", docType: value.docType === "" };
    setErrors(next);
    if (!next.name && !next.docType) return onSubmit();
    // Take the user to the first field that needs fixing.
    document.getElementById(next.name ? `${uid}-name` : `${uid}-type`)?.focus();
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5">
      <h2 ref={headingRef} tabIndex={-1} className="text-2xl font-bold text-brand-900">
        {t("details.heading")}
      </h2>
      <div className="flex max-w-xl flex-col gap-1.5">
        <label htmlFor={`${uid}-name`} className="font-semibold text-ink">
          {t("details.nameLabel")}
        </label>
        <p id={ids.hint} className="text-sm text-ink-muted">
          {t("details.nameHint")}
        </p>
        <input
          id={`${uid}-name`}
          type="text"
          autoComplete="off"
          value={value.name}
          onChange={(e) => onChange({ ...value, name: e.target.value })}
          aria-invalid={errors.name || undefined}
          aria-describedby={errors.name ? `${ids.hint} ${ids.nameError}` : ids.hint}
          className={field}
        />
        {errors.name && (
          <p id={ids.nameError} className="text-sm font-semibold text-danger">
            {t("details.nameError")}
          </p>
        )}
      </div>
      <div className="flex max-w-xl flex-col gap-1.5">
        <label htmlFor={`${uid}-type`} className="font-semibold text-ink">
          {t("details.typeLabel")}
        </label>
        <select
          id={`${uid}-type`}
          value={value.docType}
          onChange={(e) => onChange({ ...value, docType: isPoaId(e.target.value) ? e.target.value : "" })}
          aria-invalid={errors.docType || undefined}
          aria-describedby={errors.docType ? ids.typeError : undefined}
          className={field}
        >
          <option value="">{t("details.typePlaceholder")}</option>
          {POA_TYPES.map(({ id }) => (
            <option key={id} value={id}>
              {t(`docTypes.${id}`)}
            </option>
          ))}
        </select>
        {errors.docType && (
          <p id={ids.typeError} className="text-sm font-semibold text-danger">
            {t("details.typeError")}
          </p>
        )}
      </div>
      <div>
        <button type="submit" className="rounded-control bg-brand-700 px-5 py-2.5 font-semibold text-white hover:bg-brand-900">
          {t("details.next")}
        </button>
      </div>
    </form>
  );
}
