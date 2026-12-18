import { getLocale, getTranslations } from "next-intl/server";
import { STATE_SLUGS, TAG_KEYS, type Scheme, type TagKey } from "@/lib/data/schemes-schema";

/** Server-side labels shared by every SchemeList. */
export async function getSchemeListProps(schemes: Scheme[]) {
  const locale = await getLocale();
  const t = await getTranslations("schemes");
  const common = await getTranslations("common");

  return {
    schemes,
    tagLabels: Object.fromEntries(TAG_KEYS.map((k) => [k, t(`tags.${k}`)])) as Record<TagKey, string>,
    ctaLabel: t("cta"),
    newTabLabel: common("newTab"),
    borrowedLabels: Object.fromEntries(
      STATE_SLUGS.map((s) => [s, t("borrowed", { state: t(`states.${s}`) })]),
    ),
    contentLang: locale === "en" ? undefined : ("en" as const),
    filterLabel: t("filterLabel"),
    allLabel: t("allTags"),
    showingTemplate: t.raw("showing") as string,
  };
}
