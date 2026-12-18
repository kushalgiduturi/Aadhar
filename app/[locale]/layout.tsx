import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { connection } from "next/server";
import { fontVariables } from "@/app/fonts";
import { NoticeBanner } from "@/components/layout/notice-banner";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { SkipLink } from "@/components/layout/skip-link";
import { TricolorStrip } from "@/components/layout/tricolor-strip";
import { routing } from "@/i18n/routing";
import "../globals.css";

// Only en, hi and te exist. Anything else gets the server-rendered
// app/global-not-found.tsx through the proxy guard (lib/routing/unknown-params.ts), which
// rewrites unknown locale-like URLs; dynamicParams = false alone is not enough with per-request
// rendering (Next 16 cannot server-render a segment not-found under a dynamic root layout).
export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("title"), description: t("description") };
}

export default async function LocaleLayout({ children }: LayoutProps<"/[locale]">) {
  // Render per request so Next can stamp this request's CSP nonce on its scripts (plan ruling R1).
  await connection();
  const locale = await getLocale();
  const common = await getTranslations("common");
  const notice = await getTranslations("notice");

  return (
    <html lang={locale} className={`${fontVariables} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <NextIntlClientProvider>
          <SkipLink label={common("skipToContent")} />
          <TricolorStrip />
          <SiteHeader />
          <NoticeBanner text={notice("text")} />
          <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
            {children}
          </main>
          <SiteFooter />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
