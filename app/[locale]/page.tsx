import { getTranslations } from "next-intl/server";

export default async function HomePage() {
  const t = await getTranslations("landing");
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-12 md:px-8">
      <h1 className="text-3xl font-bold text-brand-900">{t("heading")}</h1>
    </div>
  );
}
