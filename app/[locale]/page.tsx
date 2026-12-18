import { LayoutGrid, Landmark } from "lucide-react";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { GlobalSearch } from "@/components/landing/global-search";
import { PrimaryCard } from "@/components/landing/primary-card";
import { getSchemeMeta } from "@/lib/data/schemes";
import { STATE_SLUGS, type StateSlug } from "@/lib/data/schemes-schema";
import { CATEGORY_SLUGS, type CategorySlug } from "@/lib/data/services-schema";
import { roundDownToThousand } from "@/lib/format";
import { buildDocs } from "@/lib/search/build-docs";

export default async function HomePage() {
  const t = await getTranslations("landing");
  const locale = await getLocale();
  const categories = await getTranslations("services.categories");
  const schemes = await getTranslations("schemes");
  const common = await getTranslations("common");
  const format = await getFormatter();
  const count = format.number(roundDownToThousand(getSchemeMeta().total));

  const docs = buildDocs({
    categoryNames: Object.fromEntries(CATEGORY_SLUGS.map((s) => [s, categories(s)])) as Record<CategorySlug, string>,
    schemeContext: {
      central: schemes("centralHeading"),
      states: Object.fromEntries(STATE_SLUGS.map((s) => [s, schemes(`states.${s}`)])) as Record<StateSlug, string>,
    },
  });
  const labels = {
    placeholder: t("search.placeholder"),
    inputLabel: t("search.inputLabel"),
    idleHint: t("search.idleHint"),
    noResults: t("search.noResults"),
    resultCount: t.raw("search.resultCount") as string,
    groupSchemes: t("search.groupSchemes"),
    groupServices: t("search.groupServices"),
    groupCategories: t("search.groupCategories"),
    newTab: common("newTab"),
    clear: t("search.clear"),
  };

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-8 px-4 py-12 md:px-8">
      <h1 className="text-3xl font-bold text-brand-900">{t("heading")}</h1>
      <GlobalSearch docs={docs} labels={labels} locale={locale} />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <PrimaryCard href="/schemes" title={t("schemesTitle")} body={t("schemesBody", { count })} cta={t("schemesCta")} icon={Landmark} />
        <PrimaryCard href="/services" title={t("servicesTitle")} body={t("servicesBody")} cta={t("servicesCta")} icon={LayoutGrid} />
      </div>
    </div>
  );
}
