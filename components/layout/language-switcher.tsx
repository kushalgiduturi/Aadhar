"use client";

import { useLocale, useTranslations } from "next-intl";
import { useId, useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";

const LANGUAGE_NAMES: Record<Locale, string> = {
  en: "English",
  hi: "हिंदी",
  te: "తెలుగు",
};

export function LanguageSwitcher() {
  const t = useTranslations("header");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const id = useId();

  function onChange(next: string) {
    // Keep the query string (e.g. ?category=transport) when switching language.
    const search = window.location.search;
    startTransition(() => {
      router.replace(`${pathname}${search}`, { locale: next as Locale });
    });
  }

  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-sm font-semibold text-ink">
        {t("languageLabel")}
      </label>
      <select
        id={id}
        value={locale}
        disabled={isPending}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 rounded-control border border-line bg-surface px-3 text-sm text-ink"
      >
        {routing.locales.map((code) => (
          <option key={code} value={code} lang={code}>
            {LANGUAGE_NAMES[code]}
          </option>
        ))}
      </select>
    </div>
  );
}
