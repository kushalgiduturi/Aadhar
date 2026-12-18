import { LayoutGrid, Landmark } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { PrimaryCard } from "@/components/landing/primary-card";
import { getSchemeMeta } from "@/lib/data/schemes";
import { roundDownToThousand } from "@/lib/format";

export default async function HomePage() {
  const t = await getTranslations("landing");
  const format = await getFormatter();
  const count = format.number(roundDownToThousand(getSchemeMeta().total));

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-8 px-4 py-12 md:px-8">
      <h1 className="text-3xl font-bold text-brand-900">{t("heading")}</h1>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <PrimaryCard href="/schemes" title={t("schemesTitle")} body={t("schemesBody", { count })} cta={t("schemesCta")} icon={Landmark} />
        <PrimaryCard href="/services" title={t("servicesTitle")} body={t("servicesBody")} cta={t("servicesCta")} icon={LayoutGrid} />
      </div>
    </div>
  );
}
