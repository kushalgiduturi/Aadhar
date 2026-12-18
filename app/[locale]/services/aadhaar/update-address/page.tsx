import { Clock, Receipt } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { PageShell } from "@/components/schemes/page-shell";
import { DocumentsAccordion } from "@/components/update-address/documents-accordion";
import { OptionCard } from "@/components/update-address/option-card";
import { POA_TYPES } from "@/data/poa";
import { getPathname } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("updateAddress");
  const meta = await getTranslations("meta");
  return { title: `${t("heading")} | ${meta("title")}` };
}

export default async function UpdateAddressPage() {
  const locale = await getLocale();
  const t = await getTranslations("updateAddress");
  const nav = await getTranslations("nav");
  const aadhaar = await getTranslations("aadhaar");
  const bc = await getTranslations("breadcrumbs");

  const chip = "inline-flex items-center gap-1.5 rounded-chip bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-900";

  return (
    <PageShell
      breadcrumbs={[
        { label: nav("home"), href: getPathname({ href: "/", locale }) },
        { label: nav("services"), href: getPathname({ href: "/services", locale }) },
        { label: aadhaar("breadcrumb"), href: getPathname({ href: "/services/aadhaar", locale }) },
        { label: t("breadcrumb") },
      ]}
      breadcrumbLabel={bc("label")}
      heading={t("heading")}
      intro={
        <>
          <p className="text-base text-ink-muted">{t("subtitle")}</p>
          <p className="flex flex-wrap gap-2 pt-1">
            <span className={chip}>
              <Receipt aria-hidden="true" className="size-4" />
              {t("feeBadge")}
            </span>
            <span className={chip}>
              <Clock aria-hidden="true" className="size-4" />
              {t("timeBadge")}
            </span>
          </p>
        </>
      }
    >
      <section aria-labelledby="how-heading" className="flex flex-col gap-4">
        <h2 id="how-heading" className="text-2xl font-bold text-brand-900">
          {t("question")}
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <OptionCard
            title={t("optionDocument.title")}
            body={t("optionDocument.body")}
            cta={{ label: t("start"), href: "/services/aadhaar/update-address/upload" }}
          />
          <OptionCard title={t("optionFamily.title")} body={t("optionFamily.body")} />
        </div>
      </section>
      <DocumentsAccordion
        label={t("documentsToggle")}
        hint={t("documentsHint")}
        source={t("documentsSource")}
        items={POA_TYPES.map(({ id }) => ({ id, label: t(`poa.${id}`) }))}
      />
    </PageShell>
  );
}
