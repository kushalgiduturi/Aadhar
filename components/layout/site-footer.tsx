import { getTranslations } from "next-intl/server";
import { ExternalLink } from "@/components/ui/external-link";

const REFERENCE_PORTALS = [
  { key: "indiaGov", href: "https://india.gov.in/" },
  { key: "myScheme", href: "https://www.myscheme.gov.in/search" },
  { key: "umang", href: "https://web.umang.gov.in/landing/services" },
] as const;

export async function SiteFooter() {
  const t = await getTranslations("footer");
  const common = await getTranslations("common");
  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="mx-auto grid w-full max-w-[1200px] gap-8 px-4 py-8 text-sm md:grid-cols-3 md:px-8">
        <section>
          <h2 className="mb-2 font-semibold text-brand-900">{t("referenceHeading")}</h2>
          <ul className="space-y-2">
            {REFERENCE_PORTALS.map((portal) => (
              <li key={portal.key}>
                <ExternalLink href={portal.href} newTabLabel={common("newTab")} className="text-brand-700">
                  {t(portal.key)}
                </ExternalLink>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="mb-2 font-semibold text-brand-900">{t("accessibilityHeading")}</h2>
          <p className="text-ink-muted">{t("accessibilityText")}</p>
        </section>
        <section>
          <h2 className="mb-2 font-semibold text-brand-900">{t("disclaimerHeading")}</h2>
          <p className="text-ink-muted">{t("disclaimerText")}</p>
        </section>
      </div>
    </footer>
  );
}
