import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LanguageSwitcher } from "./language-switcher";
import { SiteLogo } from "./site-logo";

export async function SiteHeader() {
  const t = await getTranslations("header");
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-8">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-3 rounded-control"
        >
          <SiteLogo />
          <span className="text-base font-bold leading-snug text-brand-900 md:text-lg">{t("title")}</span>
        </Link>
        <LanguageSwitcher />
      </div>
    </header>
  );
}
