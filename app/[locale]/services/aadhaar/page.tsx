import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { MenuGroup } from "@/components/aadhaar/menu-group";
import { MenuItem } from "@/components/aadhaar/menu-item";
import { PageShell } from "@/components/schemes/page-shell";
import { AADHAAR_GROUPS } from "@/data/services";
import { getPathname } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("aadhaar");
  const meta = await getTranslations("meta");
  return { title: `${t("heading")} | ${meta("title")}` };
}

export default async function AadhaarMenuPage() {
  const locale = await getLocale();
  const t = await getTranslations("aadhaar");
  const services = await getTranslations("services");
  const common = await getTranslations("common");
  const nav = await getTranslations("nav");
  const bc = await getTranslations("breadcrumbs");

  return (
    <PageShell
      breadcrumbs={[
        { label: nav("home"), href: getPathname({ href: "/", locale }) },
        { label: nav("services"), href: getPathname({ href: "/services", locale }) },
        { label: t("breadcrumb") },
      ]}
      breadcrumbLabel={bc("label")}
      heading={t("heading")}
      intro={<p className="text-base text-ink-muted">{t("intro")}</p>}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        {AADHAAR_GROUPS.map((group) => (
          <MenuGroup key={group.id} id={group.id} title={t(`groups.${group.id}`)} highlight={group.highlight}>
            {group.items.map((item) => (
              <li key={item.id}>
                <MenuItem
                  item={item}
                  label={t(`items.${item.id}`)}
                  comingSoonLabel={services("comingSoon")}
                  officialLinkLabel={t("officialLink")}
                  newTabLabel={common("newTab")}
                  inPersonLabel={t("inPerson")}
                />
              </li>
            ))}
          </MenuGroup>
        ))}
      </div>
    </PageShell>
  );
}
