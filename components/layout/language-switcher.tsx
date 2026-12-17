"use client";

import { useLocale, useTranslations } from "next-intl";
import type { MouseEvent } from "react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

const LANGUAGE_NAMES: Record<Locale, string> = {
  en: "English",
  hi: "हिंदी",
  te: "తెలుగు",
};

type LanguageLinksProps = {
  current: string;
  pathname: string;
  label: string;
  onSelect?: (event: MouseEvent<HTMLAnchorElement>, locale: Locale) => void;
};

/**
 * Language choice as plain links (WCAG 3.2.2): focusing or arrowing never
 * navigates; only activating a link does. Works without JavaScript too.
 */
export function LanguageLinks({ current, pathname, label, onSelect }: LanguageLinksProps) {
  return (
    <nav aria-label={label}>
      <ul className="flex items-center gap-1">
        {routing.locales.map((locale) => {
          const isCurrent = locale === current;
          return (
            <li key={locale}>
              <Link
                href={pathname}
                locale={locale}
                lang={locale}
                hrefLang={locale}
                aria-current={isCurrent ? "true" : undefined}
                onClick={onSelect ? (event) => onSelect(event, locale) : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-control px-3 text-sm font-semibold",
                  isCurrent ? "bg-brand-700 text-white" : "text-brand-700 hover:bg-brand-50",
                )}
              >
                {LANGUAGE_NAMES[locale]}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function LanguageSwitcher() {
  const t = useTranslations("header");
  const current = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  function keepQuery(event: MouseEvent<HTMLAnchorElement>, locale: Locale) {
    const search = window.location.search;
    if (!search || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    router.replace(`${pathname}${search}`, { locale });
  }

  return <LanguageLinks current={current} pathname={pathname} label={t("languageLabel")} onSelect={keepQuery} />;
}
