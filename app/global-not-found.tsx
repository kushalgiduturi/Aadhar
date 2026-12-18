import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { hasLocale } from "next-intl";
import { fontVariables } from "@/app/fonts";
import { NoticeBanner } from "@/components/layout/notice-banner";
import { SiteLogo } from "@/components/layout/site-logo";
import { TricolorStrip } from "@/components/layout/tricolor-strip";
import { routing, type Locale } from "@/i18n/routing";
import en from "@/messages/en.json";
import hi from "@/messages/hi.json";
import te from "@/messages/te.json";
import "./globals.css";

/**
 * Every unmatched URL lands here (server-rendered, real 404). The root layout
 * lives in app/[locale], where Next 16 cannot server-render a segment
 * not-found, so this page is the 404 for the whole app.
 */
const MESSAGES: Record<Locale, typeof en> = { en, hi, te };

// Set by next-intl's proxy for URLs with a supported locale prefix, and by our own rewrite to
// the unmatched path (proxy.ts) so guarded unknown URLs keep their locale.
async function requestLocale(): Promise<Locale> {
  const value = (await headers()).get("x-next-intl-locale");
  return hasLocale(routing.locales, value) ? value : routing.defaultLocale;
}

export async function generateMetadata(): Promise<Metadata> {
  const m = MESSAGES[await requestLocale()];
  return { title: `${m.notFound.heading} | ${m.meta.title}` };
}

export default async function GlobalNotFound() {
  const locale = await requestLocale();
  const m = MESSAGES[locale];
  return (
    <html lang={locale} className={`${fontVariables} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <TricolorStrip />
        <header className="border-b border-line bg-surface">
          <div className="mx-auto flex w-full max-w-[1200px] items-center gap-3 px-4 py-3 md:px-8">
            <SiteLogo />
            <span className="text-base font-bold leading-snug text-brand-900 md:text-lg">{m.header.title}</span>
          </div>
        </header>
        <NoticeBanner text={m.notice.text} />
        <main id="main" className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-16 md:px-8">
          <h1 className="text-3xl font-bold text-brand-900">{m.notFound.heading}</h1>
          <p className="mt-3 text-ink-muted">{m.notFound.body}</p>
          <Link href={`/${locale}`} className="mt-6 inline-block font-semibold text-brand-700 underline">
            {m.notFound.backHome}
          </Link>
        </main>
      </body>
    </html>
  );
}
