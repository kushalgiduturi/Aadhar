import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { PageShell } from "@/components/schemes/page-shell";
import { UploadFlow } from "@/components/upload/upload-flow";
import { getPathname } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("upload");
  const meta = await getTranslations("meta");
  return { title: `${t("heading")} | ${meta("title")}` };
}

export default async function UploadPage() {
  const locale = await getLocale();
  const t = await getTranslations("upload");
  const nav = await getTranslations("nav");
  const aadhaar = await getTranslations("aadhaar");
  const address = await getTranslations("updateAddress");
  const bc = await getTranslations("breadcrumbs");

  return (
    <PageShell
      breadcrumbs={[
        { label: nav("home"), href: getPathname({ href: "/", locale }) },
        { label: nav("services"), href: getPathname({ href: "/services", locale }) },
        { label: aadhaar("breadcrumb"), href: getPathname({ href: "/services/aadhaar", locale }) },
        { label: address("breadcrumb"), href: getPathname({ href: "/services/aadhaar/update-address", locale }) },
        { label: t("breadcrumb") },
      ]}
      breadcrumbLabel={bc("label")}
      heading={t("heading")}
      intro={<p className="text-base text-ink-muted">{t("intro")}</p>}
    >
      <UploadFlow />
    </PageShell>
  );
}
