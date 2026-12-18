import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { getSchemeListProps } from "@/components/schemes/list-props";
import { PageShell } from "@/components/schemes/page-shell";
import { SchemeList } from "@/components/schemes/scheme-list";
import { SourceNotes } from "@/components/schemes/source-notes";
import { getPathname } from "@/i18n/navigation";
import { countKeys } from "@/lib/data/count-keys";
import { getStateSchemes, isStateSlug } from "@/lib/data/schemes";
import { STATE_SLUGS, type StateSlug } from "@/lib/data/schemes-schema";

// Only the 7 listed states/UTs exist. Unknown slugs never reach this page: the proxy guard
// (lib/routing/unknown-params.ts, GUARDS) rewrites them to app/global-not-found.tsx, because
// dynamicParams = false alone would 500 with per-request rendering. Never call notFound() here.
export const dynamicParams = false;

export function generateStaticParams() {
  return STATE_SLUGS.map((slug) => ({ slug }));
}

async function resolveSlug(params: PageProps<"/[locale]/schemes/state/[slug]">["params"]): Promise<StateSlug> {
  const { slug } = await params;
  if (!isStateSlug(slug)) throw new Error(`Unknown state slug "${slug}"`); // unreachable: dynamicParams = false
  return slug;
}

export async function generateMetadata({ params }: PageProps<"/[locale]/schemes/state/[slug]">): Promise<Metadata> {
  const slug = await resolveSlug(params);
  const t = await getTranslations("schemes");
  const meta = await getTranslations("meta");
  return { title: `${t("stateHeading", { state: t(`states.${slug}`) })} | ${meta("title")}` };
}

export default async function StateSchemesPage({ params }: PageProps<"/[locale]/schemes/state/[slug]">) {
  const slug = await resolveSlug(params);
  const locale = await getLocale();
  const t = await getTranslations("schemes");
  const nav = await getTranslations("nav");
  const bc = await getTranslations("breadcrumbs");
  const format = await getFormatter();
  const file = getStateSchemes(slug);
  const state = t(`states.${slug}`);
  const date = format.dateTime(new Date(file.fetchedAt), { dateStyle: "medium" });

  return (
    <PageShell
      breadcrumbs={[
        { label: nav("home"), href: getPathname({ href: "/", locale }) },
        { label: nav("schemes"), href: getPathname({ href: "/schemes", locale }) },
        { label: state },
      ]}
      breadcrumbLabel={bc("label")}
      heading={t("stateHeading", { state })}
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
