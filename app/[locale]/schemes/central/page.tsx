import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { getSchemeListProps } from "@/components/schemes/list-props";
import { PageShell } from "@/components/schemes/page-shell";
import { SchemeList } from "@/components/schemes/scheme-list";
import { SourceNotes } from "@/components/schemes/source-notes";
import { getPathname } from "@/i18n/navigation";
import { countKeys } from "@/lib/data/count-keys";
import { getCentralSchemes } from "@/lib/data/schemes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("schemes");
  const meta = await getTranslations("meta");
  return { title: `${t("centralHeading")} | ${meta("title")}` };
}

export default async function CentralSchemesPage() {
  const locale = await getLocale();
  const t = await getTranslations("schemes");
  const nav = await getTranslations("nav");
  const bc = await getTranslations("breadcrumbs");
  const format = await getFormatter();
  const file = getCentralSchemes();
  const date = format.dateTime(new Date(file.fetchedAt), { dateStyle: "medium" });

  return (
    <PageShell
      breadcrumbs={[
        { label: nav("home"), href: getPathname({ href: "/", locale }) },
        { label: nav("schemes"), href: getPathname({ href: "/schemes", locale }) },
        { label: t("centralHeading") },
      ]}
      breadcrumbLabel={bc("label")}
      heading={t("centralHeading")}
      intro={
        <>
          <p className="text-base text-ink">{t(countKeys(file.countSource).intro, { count: format.number(file.liveCount) })}</p>
          <SourceNotes source={t("sourceNote", { date })} englishNote={locale === "en" ? undefined : t("englishNote")} />
        </>
      }
    >
      <SchemeList {...await getSchemeListProps(file.schemes)} />
    </PageShell>
  );
}
