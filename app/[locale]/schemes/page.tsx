import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { getSchemeListProps } from "@/components/schemes/list-props";
import { MetricBanner } from "@/components/schemes/metric-banner";
import { PageShell } from "@/components/schemes/page-shell";
import { SchemeList } from "@/components/schemes/scheme-list";
import { SourceNotes } from "@/components/schemes/source-notes";
import { StateCard } from "@/components/schemes/state-card";
import { ViewToggle } from "@/components/schemes/view-toggle";
import { getPathname } from "@/i18n/navigation";
import { countKeys } from "@/lib/data/count-keys";
import { getAllStates, getCentralSchemes, getSchemeMeta } from "@/lib/data/schemes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("schemes");
  const meta = await getTranslations("meta");
  return { title: `${t("heading")} | ${meta("title")}` };
}

export default async function SchemesPage() {
  const locale = await getLocale();
  const t = await getTranslations("schemes");
  const nav = await getTranslations("nav");
  const bc = await getTranslations("breadcrumbs");
  const format = await getFormatter();
  const meta = getSchemeMeta();
  const date = format.dateTime(new Date(meta.fetchedAt), { dateStyle: "medium" });

  const stateView = (
    <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {getAllStates().map((f) => (
        <li key={f.jurisdiction}>
          <StateCard
            href={`/schemes/state/${f.jurisdiction}`}
            name={t(`states.${f.jurisdiction as Exclude<typeof f.jurisdiction, "central">}`)}
            countLabel={t(countKeys(f.countSource).badge, { count: format.number(f.liveCount) })}
          />
        </li>
      ))}
    </ul>
  );
  const centralView = <SchemeList {...await getSchemeListProps(getCentralSchemes().schemes)} />;

  return (
    <PageShell
      breadcrumbs={[{ label: nav("home"), href: getPathname({ href: "/", locale }) }, { label: nav("schemes") }]}
      breadcrumbLabel={bc("label")}
      heading={t("heading")}
      intro={<SourceNotes source={t("sourceNote", { date })} englishNote={locale === "en" ? undefined : t("englishNote")} />}
    >
      <MetricBanner
        totalLabel={t("totalLabel")}
        total={format.number(meta.total)}
        note={t(countKeys(meta.countSource).note, { date })}
      />
      <ViewToggle
        labels={{ state: t("stateToggle"), central: t("centralToggle") }}
        counts={{ state: format.number(meta.state), central: format.number(meta.central) }}
        stateView={stateView}
        centralView={centralView}
      />
    </PageShell>
  );
}
