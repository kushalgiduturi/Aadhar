import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageShell } from "@/components/schemes/page-shell";
import { SourceNotes } from "@/components/schemes/source-notes";
import { ServiceGrid } from "@/components/services/service-grid";
import { ServicesBrowser } from "@/components/services/services-browser";
import { StaticCategoryTabs } from "@/components/services/static-category-tabs";
import { SERVICE_CATEGORIES } from "@/data/services";
import { getPathname } from "@/i18n/navigation";
import type { CategorySlug } from "@/lib/data/services-schema";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("services");
  const meta = await getTranslations("meta");
  return { title: `${t("heading")} | ${meta("title")}` };
}

export default async function ServicesPage() {
  const locale = await getLocale();
  const t = await getTranslations("services");
  const nav = await getTranslations("nav");
  const bc = await getTranslations("breadcrumbs");
  const contentLang = locale === "en" ? undefined : ("en" as const);

  const tabs = SERVICE_CATEGORIES.map((c) => ({ slug: c.slug, label: t(`categories.${c.slug}`) }));
  const panels = Object.fromEntries(
    SERVICE_CATEGORIES.map((c) => [
      c.slug,
      <ServiceGrid
        key={c.slug}
        services={c.services}
        categoryLabel={t(`categories.${c.slug}`)}
        comingSoonLabel={t("comingSoon")}
        comingSoonDescription={t("comingSoonDescription")}
        contentLang={contentLang}
      />,
    ]),
  ) as Record<CategorySlug, React.ReactNode>;
  const tabProps = {
    tabs,
    panels,
    label: t("tablistLabel"),
    scrollLabels: { left: t("scrollLeft"), right: t("scrollRight") },
  };

  return (
    <PageShell
      breadcrumbs={[{ label: nav("home"), href: getPathname({ href: "/", locale }) }, { label: nav("services") }]}
      breadcrumbLabel={bc("label")}
      heading={t("heading")}
      intro={<SourceNotes source={t("intro")} englishNote={contentLang ? t("englishNote") : undefined} />}
    >
      <Suspense fallback={<StaticCategoryTabs {...tabProps} />}>
        <ServicesBrowser {...tabProps} />
      </Suspense>
    </PageShell>
  );
}
